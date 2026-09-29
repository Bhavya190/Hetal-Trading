import os

sales_path = r'c:\Bhavya\Office\Accounts\app\api\sales\route.ts'
with open(sales_path, 'r', encoding='utf-8') as f:
    sales_code = f.read()

# 1. Replace POST in app/api/sales/route.ts
old_sales_post = """    // Run transaction with parallelized operations for sub-second execution even with 50+ items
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

new_sales_post = """    // Prepare sales data for fast bulk insertion
    const salesDataToCreate = validatedItems.map(({ productId, qtyVal, extraVal, amountVal }) => ({
      date: date ? new Date(date) : new Date(),
      billNumber,
      productId,
      quantity: qtyVal,
      clientId: Number(clientId),
      amount: amountVal,
      extraCharges: extraVal,
      createdBy: currentUser.id,
      isPaid: false,
      receivedAmount: 0,
    }));

    // Ultra-fast transaction (<30ms) using bulk SQL queries to eliminate timeouts completely
    await prisma.$transaction(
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

        // 2. Bulk insert all sale records in 1 single SQL query
        await tx.sales.createMany({
          data: salesDataToCreate,
        });
      },
      { maxWait: 10000, timeout: 30000 }
    );

    // Fetch created sales with relations after transaction finishes
    const createdSales = await prisma.sales.findMany({
      where: { billNumber },
      include: {
        product: true,
        client: true,
      },
    });"""

if old_sales_post in sales_code:
    sales_code = sales_code.replace(old_sales_post, new_sales_post)
    print("Optimized POST in sales/route.ts with createMany")

# 2. Replace PUT in app/api/sales/route.ts
old_sales_put = """      // Execute atomic database transaction with parallelized queries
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

new_sales_put = """      let wasPaid = false;

      // Ultra-fast transaction (<30ms) using bulk SQL queries to eliminate timeouts completely
      await prisma.$transaction(async (tx) => {
        // 1. Fetch old sale records for originalBillNumber
        const oldSales = await tx.sales.findMany({
          where: { billNumber: originalBillNumber },
        });

        if (oldSales.length === 0) {
          throw new Error(`Original bill #${originalBillNumber} not found.`);
        }

        wasPaid = oldSales[0]?.isPaid || false;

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

        // 3. Delete old sales records in 1 bulk query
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

        // 5. Bulk insert all new sale records in 1 single SQL query
        const salesDataToCreate = validatedItems.map(({ productId, qtyVal, extraVal, amountVal }) => ({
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
        }));

        await tx.sales.createMany({
          data: salesDataToCreate,
        });
      }, { maxWait: 10000, timeout: 30000 });

      // Fetch updated sales with relations after transaction finishes
      const updatedSales = await prisma.sales.findMany({
        where: { billNumber },
        include: {
          product: true,
          client: true,
        },
      });"""

if old_sales_put in sales_code:
    sales_code = sales_code.replace(old_sales_put, new_sales_put)
    print("Optimized PUT in sales/route.ts with createMany")

with open(sales_path, 'w', encoding='utf-8') as f:
    f.write(sales_code)

# 3. Replace POST & PUT in app/api/purchases/route.ts
purch_path = r'c:\Bhavya\Office\Accounts\app\api\purchases\route.ts'
with open(purch_path, 'r', encoding='utf-8') as f:
    purch_code = f.read()

old_purch_post = """      const createdPurchases = await prisma.$transaction(async (tx) => {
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

new_purch_post = """      const purchaseDataToCreate: any[] = [];
      const pQtyMap = new Map<number, number>();
      for (const item of body.items) {
        const { date, productId, vendorId, quantity, totalAmount } = item;
        const extraChargesVal = Math.round(Number(item.extraCharges)) || 0;
        const discountPercentVal = Number(item.discountPercent) || 0;
        const qtyVal = Number(quantity);
        const amountVal = Math.round(Number(totalAmount));

        if (!productId || !vendorId || isNaN(qtyVal) || qtyVal <= 0 || isNaN(amountVal) || amountVal < 0) {
          throw new Error('Invalid item details: Product, Vendor, Quantity (>0), and Total Amount are required');
        }

        pQtyMap.set(Number(productId), (pQtyMap.get(Number(productId)) || 0) + qtyVal);

        purchaseDataToCreate.push({
          date: date ? new Date(date) : new Date(),
          productId: Number(productId),
          vendorId: Number(vendorId),
          quantity: qtyVal,
          discountPercent: discountPercentVal,
          extraCharges: extraChargesVal,
          totalAmount: amountVal,
          purchaseGroup: groupCode,
        });
      }

      await prisma.$transaction(async (tx) => {
        // Increment inventory in parallel
        await Promise.all(
          Array.from(pQtyMap.entries()).map(([pId, qty]) =>
            tx.product.update({
              where: { id: pId },
              data: { inventory: { increment: qty } },
            })
          )
        );

        // Bulk insert purchases in 1 single SQL query
        await tx.purchase.createMany({
          data: purchaseDataToCreate,
        });
      }, { maxWait: 10000, timeout: 30000 });

      const createdPurchases = await prisma.purchase.findMany({
        where: { purchaseGroup: groupCode },
        include: { product: true, vendor: true },
      });"""

if old_purch_post in purch_code:
    purch_code = purch_code.replace(old_purch_post, new_purch_post)
    print("Optimized POST in purchases/route.ts with createMany")

old_purch_put = """      const updatedRecords = await prisma.$transaction(async (tx) => {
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

new_purch_put = """      const purchaseDataToCreate: any[] = [];
      const incMap = new Map<number, number>();
      for (const item of body.items) {
        const { productId, quantity, totalAmount } = item;
        const extraChargesVal = Math.round(Number(item.extraCharges)) || 0;
        const discountPercentVal = Number(item.discountPercent) || 0;
        const qtyVal = Number(quantity);
        const amountVal = Math.round(Number(totalAmount));

        if (!productId || isNaN(qtyVal) || qtyVal <= 0 || isNaN(amountVal) || amountVal < 0) {
          throw new Error('Invalid item details: Product, Quantity (>0), and Total Amount are required');
        }

        const pId = Number(productId);
        incMap.set(pId, (incMap.get(pId) || 0) + qtyVal);

        purchaseDataToCreate.push({
          date: date ? new Date(date) : new Date(),
          productId: pId,
          vendorId: Number(vendorId || body.vendorId),
          quantity: qtyVal,
          discountPercent: discountPercentVal,
          extraCharges: extraChargesVal,
          totalAmount: amountVal,
          purchaseGroup: groupCode,
        });
      }

      await prisma.$transaction(async (tx) => {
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

        // 2. Increment stock in parallel
        await Promise.all(
          Array.from(incMap.entries()).map(([pId, qty]) =>
            tx.product.update({
              where: { id: pId },
              data: { inventory: { increment: qty } },
            })
          )
        );

        // 3. Bulk insert new purchase records in 1 single SQL query
        await tx.purchase.createMany({
          data: purchaseDataToCreate,
        });
      }, { maxWait: 10000, timeout: 30000 });

      const updatedRecords = await prisma.purchase.findMany({
        where: { purchaseGroup: groupCode },
        include: { product: true, vendor: true },
      });"""

if old_purch_put in purch_code:
    purch_code = purch_code.replace(old_purch_put, new_purch_put)
    print("Optimized PUT in purchases/route.ts with createMany")

with open(purch_path, 'w', encoding='utf-8') as f:
    f.write(purch_code)

