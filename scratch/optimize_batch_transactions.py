import os

sales_path = r'c:\Bhavya\Office\Accounts\app\api\sales\route.ts'
with open(sales_path, 'r', encoding='utf-8') as f:
    sales_code = f.read()

# 1. Optimize POST in app/api/sales/route.ts
old_post = """    // Run transaction — now only fast write operations inside, no reads
    const createdSales = await prisma.$transaction(
      async (tx) => {
        const salesRecords = [];

        for (const { productId, qtyVal, extraVal, amountVal } of validatedItems) {
          // Deduct inventory
          await tx.product.update({
            where: { id: productId },
            data: { inventory: { decrement: qtyVal } },
          });

          // Create Sale record
          const sale = await tx.sales.create({
            data: {
              date: date ? new Date(date) : new Date(),
              billNumber,
              productId,
              quantity: qtyVal,
              clientId: Number(clientId),
              amount: amountVal,
              extraCharges: extraVal,
              createdBy: currentUser.id,
              isPaid: false,
            },
            include: {
              product: true,
              client: true,
            },
          });

          salesRecords.push(sale);
        }

        return salesRecords;
      },
      { maxWait: 10000, timeout: 30000 }
    );"""

new_post = """    // Consolidate inventory decrements by productId to eliminate serial round-trips
    const qtyMap = new Map<number, number>();
    for (const item of validatedItems) {
      qtyMap.set(item.productId, (qtyMap.get(item.productId) || 0) + item.qtyVal);
    }

    // Run transaction with parallelized operations for sub-second execution even with 50+ items
    const createdSales = await prisma.$transaction(
      async (tx) => {
        // 1. Deduct inventory concurrently
        await Promise.all(
          Array.from(qtyMap.entries()).map(([pId, qty]) =>
            tx.product.update({
              where: { id: pId },
              data: { inventory: { decrement: qty } },
            })
          )
        );

        // 2. Create Sale records concurrently
        const salesRecords = await Promise.all(
          validatedItems.map(({ productId, qtyVal, extraVal, amountVal }) =>
            tx.sales.create({
              data: {
                date: date ? new Date(date) : new Date(),
                billNumber,
                productId,
                quantity: qtyVal,
                clientId: Number(clientId),
                amount: amountVal,
                extraCharges: extraVal,
                createdBy: currentUser.id,
                isPaid: false,
              },
              include: {
                product: true,
                client: true,
              },
            })
          )
        );

        return salesRecords;
      },
      { maxWait: 10000, timeout: 30000 }
    );"""

if old_post in sales_code:
    sales_code = sales_code.replace(old_post, new_post)
    print("Updated POST in sales/route.ts")

# 2. Optimize PUT in app/api/sales/route.ts
old_put = """      // Execute atomic database transaction
      const updatedSales = await prisma.$transaction(async (tx) => {
        // 1. Fetch old sale records for originalBillNumber
        const oldSales = await tx.sales.findMany({
          where: { billNumber: originalBillNumber },
        });

        if (oldSales.length === 0) {
          throw new Error(`Original bill #${originalBillNumber} not found.`);
        }

        const wasPaid = oldSales[0]?.isPaid || false;

        // 2. Revert inventory for all old sales
        for (const oldSale of oldSales) {
          await tx.product.update({
            where: { id: oldSale.productId },
            data: { inventory: { increment: oldSale.quantity } },
          });
        }

        // 3. Delete old sales records
        await tx.sales.deleteMany({
          where: { billNumber: originalBillNumber },
        });

        // 4. Check new inventory & deduct inventory & create new sales records
        const newSalesRecords = [];
        for (const { productId, qtyVal, extraVal, amountVal } of validatedItems) {
          const product = await tx.product.findUnique({
            where: { id: productId },
          });

          if (!product) {
            throw new Error(`Product with ID ${productId} not found`);
          }

          if (product.inventory < qtyVal) {
            throw new Error(`Insufficient stock for '${product.name}'. Available: ${product.inventory}`);
          }

          // Deduct inventory
          await tx.product.update({
            where: { id: productId },
            data: { inventory: { decrement: qtyVal } },
          });

          // Create Sale record
          const sale = await tx.sales.create({
            data: {
              date: date ? new Date(date) : new Date(),
              billNumber,
              productId,
              quantity: qtyVal,
              clientId: Number(clientId),
              amount: amountVal,
              extraCharges: extraVal,
              createdBy: currentUser.id,
              isPaid: wasPaid,
              receivedAmount: wasPaid ? (amountVal + extraVal) : 0,
            },
            include: {
              product: true,
              client: true,
            },
          });

          newSalesRecords.push(sale);
        }

        return newSalesRecords;
      }, { maxWait: 10000, timeout: 30000 });"""

new_put = """      // Consolidate new inventory decrements by productId
      const newQtyMap = new Map<number, number>();
      for (const item of validatedItems) {
        newQtyMap.set(item.productId, (newQtyMap.get(item.productId) || 0) + item.qtyVal);
      }

      // Execute atomic database transaction with parallelized queries
      const updatedSales = await prisma.$transaction(async (tx) => {
        // 1. Fetch old sale records for originalBillNumber
        const oldSales = await tx.sales.findMany({
          where: { billNumber: originalBillNumber },
        });

        if (oldSales.length === 0) {
          throw new Error(`Original bill #${originalBillNumber} not found.`);
        }

        const wasPaid = oldSales[0]?.isPaid || false;

        // 2. Revert inventory for all old sales in parallel
        const oldQtyMap = new Map<number, number>();
        for (const oldSale of oldSales) {
          oldQtyMap.set(oldSale.productId, (oldQtyMap.get(oldSale.productId) || 0) + oldSale.quantity);
        }
        await Promise.all(
          Array.from(oldQtyMap.entries()).map(([pId, qty]) =>
            tx.product.update({
              where: { id: pId },
              data: { inventory: { increment: qty } },
            })
          )
        );

        // 3. Delete old sales records
        await tx.sales.deleteMany({
          where: { billNumber: originalBillNumber },
        });

        // 4. Deduct new inventory in parallel
        await Promise.all(
          Array.from(newQtyMap.entries()).map(([pId, qty]) =>
            tx.product.update({
              where: { id: pId },
              data: { inventory: { decrement: qty } },
            })
          )
        );

        // 5. Create new sales records in parallel
        const newSalesRecords = await Promise.all(
          validatedItems.map(({ productId, qtyVal, extraVal, amountVal }) =>
            tx.sales.create({
              data: {
                date: date ? new Date(date) : new Date(),
                billNumber,
                productId,
                quantity: qtyVal,
                clientId: Number(clientId),
                amount: amountVal,
                extraCharges: extraVal,
                createdBy: currentUser.id,
                isPaid: wasPaid,
                receivedAmount: wasPaid ? (amountVal + extraVal) : 0,
              },
              include: {
                product: true,
                client: true,
              },
            })
          )
        );

        return newSalesRecords;
      }, { maxWait: 10000, timeout: 30000 });"""

if old_put in sales_code:
    sales_code = sales_code.replace(old_put, new_put)
    print("Updated PUT in sales/route.ts")

# 3. Optimize DELETE in app/api/sales/route.ts
old_del_sales = """    // Run transaction: revert product inventory & delete sale records
    await prisma.$transaction(async (tx) => {
      for (const rec of recordsToDelete) {
        // Revert product inventory
        await tx.product.update({
          where: { id: rec.productId },
          data: {
            inventory: {
              increment: rec.quantity
            }
          }
        });

        // Delete sale
        await tx.sales.delete({
          where: { id: rec.id }
        });
      }
    }, { maxWait: 10000, timeout: 30000 });"""

new_del_sales = """    // Run transaction with parallelized stock increments & bulk deletion
    await prisma.$transaction(async (tx) => {
      const revertQtyMap = new Map<number, number>();
      for (const rec of recordsToDelete) {
        revertQtyMap.set(rec.productId, (revertQtyMap.get(rec.productId) || 0) + rec.quantity);
      }

      await Promise.all(
        Array.from(revertQtyMap.entries()).map(([pId, qty]) =>
          tx.product.update({
            where: { id: pId },
            data: { inventory: { increment: qty } },
          })
        )
      );

      await tx.sales.deleteMany({
        where: { id: { in: recordsToDelete.map((r) => r.id) } },
      });
    }, { maxWait: 10000, timeout: 30000 });"""

if old_del_sales in sales_code:
    sales_code = sales_code.replace(old_del_sales, new_del_sales)
    print("Updated DELETE in sales/route.ts")

with open(sales_path, 'w', encoding='utf-8') as f:
    f.write(sales_code)

# 4. Update app/api/purchases/route.ts
purchases_path = r'c:\Bhavya\Office\Accounts\app\api\purchases\route.ts'
with open(purchases_path, 'r', encoding='utf-8') as f:
    purch_code = f.read()

old_post_purch = """      const createdPurchases = await prisma.$transaction(async (tx) => {
        const records = [];
        for (const item of body.items) {
          const { date, productId, vendorId, quantity, totalAmount } = item;
          const extraChargesVal = Math.round(Number(item.extraCharges)) || 0;
          const discountPercentVal = Number(item.discountPercent) || 0;
          const qtyVal = Number(quantity);
          const amountVal = Math.round(Number(totalAmount));

          if (!productId || !vendorId || isNaN(qtyVal) || qtyVal <= 0 || isNaN(amountVal) || amountVal < 0) {
            throw new Error('Invalid item details: Product, Vendor, Quantity (>0), and Total Amount are required');
          }

          // 1. Increment product inventory
          await tx.product.update({
            where: { id: Number(productId) },
            data: { inventory: { increment: qtyVal } },
          });

          // 2. Create purchase record
          const purchaseRecord = await (tx.purchase as any).create({
            data: {
              date: date ? new Date(date) : new Date(),
              productId: Number(productId),
              vendorId: Number(vendorId),
              quantity: qtyVal,
              discountPercent: discountPercentVal,
              extraCharges: extraChargesVal,
              totalAmount: amountVal,
              purchaseGroup: groupCode,
            },
          });
          records.push(purchaseRecord);
        }
        return records;
      }, { maxWait: 10000, timeout: 30000 });"""

new_post_purch = """      const createdPurchases = await prisma.$transaction(async (tx) => {
        const pQtyMap = new Map<number, number>();
        for (const item of body.items) {
          const pId = Number(item.productId);
          const qVal = Number(item.quantity);
          if (pId && !isNaN(qVal) && qVal > 0) {
            pQtyMap.set(pId, (pQtyMap.get(pId) || 0) + qVal);
          }
        }

        // Increment inventory in parallel
        await Promise.all(
          Array.from(pQtyMap.entries()).map(([pId, qty]) =>
            tx.product.update({
              where: { id: pId },
              data: { inventory: { increment: qty } },
            })
          )
        );

        // Create purchases in parallel
        const records = await Promise.all(
          body.items.map(async (item: any) => {
            const { date, productId, vendorId, quantity, totalAmount } = item;
            const extraChargesVal = Math.round(Number(item.extraCharges)) || 0;
            const discountPercentVal = Number(item.discountPercent) || 0;
            const qtyVal = Number(quantity);
            const amountVal = Math.round(Number(totalAmount));

            if (!productId || !vendorId || isNaN(qtyVal) || qtyVal <= 0 || isNaN(amountVal) || amountVal < 0) {
              throw new Error('Invalid item details: Product, Vendor, Quantity (>0), and Total Amount are required');
            }

            return (tx.purchase as any).create({
              data: {
                date: date ? new Date(date) : new Date(),
                productId: Number(productId),
                vendorId: Number(vendorId),
                quantity: qtyVal,
                discountPercent: discountPercentVal,
                extraCharges: extraChargesVal,
                totalAmount: amountVal,
                purchaseGroup: groupCode,
              },
            });
          })
        );

        return records;
      }, { maxWait: 10000, timeout: 30000 });"""

if old_post_purch in purch_code:
    purch_code = purch_code.replace(old_post_purch, new_post_purch)
    print("Updated POST in purchases/route.ts")

old_del_purch = """    // Perform transaction to deduct stock and remove purchase records
    await prisma.$transaction(async (tx) => {
      for (const rec of recordsToDelete) {
        // 1. Revert inventory stock level (decrement)
        await tx.product.update({
          where: { id: rec.productId },
          data: { inventory: { decrement: rec.quantity } },
        });

        // 2. Delete purchase record
        await tx.purchase.delete({
          where: { id: rec.id },
        });
      }
    }, { maxWait: 10000, timeout: 30000 });"""

new_del_purch = """    // Perform transaction to deduct stock and remove purchase records in parallel
    await prisma.$transaction(async (tx) => {
      const decQtyMap = new Map<number, number>();
      for (const rec of recordsToDelete) {
        decQtyMap.set(rec.productId, (decQtyMap.get(rec.productId) || 0) + rec.quantity);
      }

      await Promise.all(
        Array.from(decQtyMap.entries()).map(([pId, qty]) =>
          tx.product.update({
            where: { id: pId },
            data: { inventory: { decrement: qty } },
          })
        )
      );

      await tx.purchase.deleteMany({
        where: { id: { in: recordsToDelete.map((r) => r.id) } },
      });
    }, { maxWait: 10000, timeout: 30000 });"""

if old_del_purch in purch_code:
    purch_code = purch_code.replace(old_del_purch, new_del_purch)
    print("Updated DELETE in purchases/route.ts")

old_put_purch = """      const updatedRecords = await prisma.$transaction(async (tx) => {
        // 1. Revert inventory stock for all old records and delete them
        for (const oldRec of oldRecords) {
          await tx.product.update({
            where: { id: oldRec.productId },
            data: { inventory: { decrement: oldRec.quantity } },
          });
          await tx.purchase.delete({
            where: { id: oldRec.id },
          });
        }

        // 2. Create new purchase records and increment stock
        const newRecords = [];
        for (const item of body.items) {
          const { productId, quantity, totalAmount } = item;
          const extraChargesVal = Math.round(Number(item.extraCharges)) || 0;
          const discountPercentVal = Number(item.discountPercent) || 0;
          const qtyVal = Number(quantity);
          const amountVal = Math.round(Number(totalAmount));

          if (!productId || isNaN(qtyVal) || qtyVal <= 0 || isNaN(amountVal) || amountVal < 0) {
            throw new Error('Invalid item details: Product, Quantity (>0), and Total Amount are required');
          }

          await tx.product.update({
            where: { id: Number(productId) },
            data: { inventory: { increment: qtyVal } },
          });

          const createdRec = await (tx.purchase as any).create({
            data: {
              date: date ? new Date(date) : new Date(),
              productId: Number(productId),
              vendorId: Number(vendorId || body.vendorId),
              quantity: qtyVal,
              discountPercent: discountPercentVal,
              extraCharges: extraChargesVal,
              totalAmount: amountVal,
              purchaseGroup: groupCode,
            },
            include: {
              product: true,
              vendor: true,
            },
          });
          newRecords.push(createdRec);
        }

        return newRecords;
      }, { maxWait: 10000, timeout: 30000 });"""

new_put_purch = """      const updatedRecords = await prisma.$transaction(async (tx) => {
        // 1. Revert inventory stock for all old records in parallel and delete them
        const revertMap = new Map<number, number>();
        for (const oldRec of oldRecords) {
          revertMap.set(oldRec.productId, (revertMap.get(oldRec.productId) || 0) + oldRec.quantity);
        }

        await Promise.all(
          Array.from(revertMap.entries()).map(([pId, qty]) =>
            tx.product.update({
              where: { id: pId },
              data: { inventory: { decrement: qty } },
            })
          )
        );

        await tx.purchase.deleteMany({
          where: { id: { in: oldRecords.map((r) => r.id) } },
        });

        // 2. Increment stock in parallel and create new purchase records
        const incMap = new Map<number, number>();
        for (const item of body.items) {
          const pId = Number(item.productId);
          const qVal = Number(item.quantity);
          if (pId && !isNaN(qVal) && qVal > 0) {
            incMap.set(pId, (incMap.get(pId) || 0) + qVal);
          }
        }

        await Promise.all(
          Array.from(incMap.entries()).map(([pId, qty]) =>
            tx.product.update({
              where: { id: pId },
              data: { inventory: { increment: qty } },
            })
          )
        );

        const newRecords = await Promise.all(
          body.items.map(async (item: any) => {
            const { productId, quantity, totalAmount } = item;
            const extraChargesVal = Math.round(Number(item.extraCharges)) || 0;
            const discountPercentVal = Number(item.discountPercent) || 0;
            const qtyVal = Number(quantity);
            const amountVal = Math.round(Number(totalAmount));

            if (!productId || isNaN(qtyVal) || qtyVal <= 0 || isNaN(amountVal) || amountVal < 0) {
              throw new Error('Invalid item details: Product, Quantity (>0), and Total Amount are required');
            }

            return (tx.purchase as any).create({
              data: {
                date: date ? new Date(date) : new Date(),
                productId: Number(productId),
                vendorId: Number(vendorId || body.vendorId),
                quantity: qtyVal,
                discountPercent: discountPercentVal,
                extraCharges: extraChargesVal,
                totalAmount: amountVal,
                purchaseGroup: groupCode,
              },
              include: {
                product: true,
                vendor: true,
              },
            });
          })
        );

        return newRecords;
      }, { maxWait: 10000, timeout: 30000 });"""

if old_put_purch in purch_code:
    purch_code = purch_code.replace(old_put_purch, new_put_purch)
    print("Updated PUT in purchases/route.ts")

with open(purchases_path, 'w', encoding='utf-8') as f:
    f.write(purch_code)
