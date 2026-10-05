import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getUserFromReq } from '@/lib/auth';
import { Role } from '@prisma/client';
import { parseDateAsNoonUtc } from '@/lib/dateUtils';

let isColumnChecked = false;

async function ensurePurchaseColumnExist() {
  if (isColumnChecked) return;
  isColumnChecked = true;
  try {
    await prisma.$executeRawUnsafe(`
      ALTER TABLE "Purchase" ADD COLUMN IF NOT EXISTS "extra_charges" DOUBLE PRECISION DEFAULT 0;
      ALTER TABLE "Purchase" ADD COLUMN IF NOT EXISTS "discount_percent" DOUBLE PRECISION DEFAULT 0;
      ALTER TABLE "Purchase" ADD COLUMN IF NOT EXISTS "unit_price" DOUBLE PRECISION;
      ALTER TABLE "Purchase" ADD COLUMN IF NOT EXISTS "purchase_group" TEXT;
      ALTER TABLE "Purchase" ALTER COLUMN "quantity" TYPE DOUBLE PRECISION;
      ALTER TABLE "Product" ALTER COLUMN "inventory" TYPE DOUBLE PRECISION;
    `);
  } catch (err) {
    console.warn('Auto-create Purchase columns note:', err);
  }
}

export async function GET(req: NextRequest) {
  try {
    const currentUser = await getUserFromReq(req);
    if (!currentUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await ensurePurchaseColumnExist();

    const purchases = await prisma.purchase.findMany({
      include: {
        product: true,
        vendor: true,
      },
      orderBy: { date: 'desc' },
    });

    return NextResponse.json(purchases);
  } catch (error: any) {
    console.error('Fetch purchases error:', error);
    return NextResponse.json({ error: 'Failed to fetch purchases' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const currentUser = await getUserFromReq(req);
    if (!currentUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Only Admin and Accountant can manage purchases
    if (currentUser.role !== Role.ADMIN && currentUser.role !== Role.ACCOUNTANT) {
      return NextResponse.json({ error: 'Forbidden: Insufficient permissions' }, { status: 403 });
    }

    await ensurePurchaseColumnExist();

    const body = await req.json();

    // Handle batch purchase creation (multiple products)
    if (Array.isArray(body.items) && body.items.length > 0) {
      const groupCode = body.purchaseGroup || `pg_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      const purchaseDataToCreate: any[] = [];
      const pQtyMap = new Map<number, number>();
      for (const item of body.items) {
        const { date, productId, vendorId, quantity, totalAmount } = item;
        const extraChargesVal = Math.round(Number(item.extraCharges) || 0);
        const discountPercentVal = Number(item.discountPercent) || 0;
        const qtyVal = Number(quantity);
        const amountVal = Math.round(Number(totalAmount));

        if (!productId || !vendorId || isNaN(qtyVal) || qtyVal <= 0 || isNaN(amountVal) || amountVal < 0) {
          throw new Error('Invalid item details: Product, Vendor, Quantity (>0), and Total Amount are required');
        }

        pQtyMap.set(Number(productId), (pQtyMap.get(Number(productId)) || 0) + qtyVal);

        const unitPriceVal = item.unitPrice !== undefined && item.unitPrice !== '' && !isNaN(Number(item.unitPrice)) ? Number(item.unitPrice) : null;

        purchaseDataToCreate.push({
          date: date ? parseDateAsNoonUtc(date) : new Date(),
          productId: Number(productId),
          vendorId: Number(vendorId),
          quantity: qtyVal,
          unitPrice: unitPriceVal,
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
      });

      // Create Audit Log
      await prisma.auditLog.create({
        data: {
          userId: currentUser.id,
          action: 'CREATE_BATCH_PURCHASE_SUCCESS',
          meta: { groupCode, count: createdPurchases.length, ids: createdPurchases.map((p: any) => p.id) },
        },
      });

      return NextResponse.json(createdPurchases, { status: 201 });
    }

    const { date, productId, vendorId, quantity, totalAmount } = body;
    const extraChargesVal = Math.round(Number(body.extraCharges) || 0);
    const discountPercentVal = Number(body.discountPercent) || 0;
    const groupCode = body.purchaseGroup || `pg_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

    const qtyVal = Number(quantity);
    const amountVal = Math.round(Number(totalAmount));

    if (!productId || !vendorId || isNaN(qtyVal) || qtyVal <= 0 || isNaN(amountVal) || amountVal < 0) {
      return NextResponse.json(
        { error: 'Product ID, Vendor ID, valid quantity (>0), and total amount (>=0) are required' },
        { status: 400 }
      );
    }

    // Verify product exists
    const product = await prisma.product.findUnique({
      where: { id: Number(productId) },
    });
    if (!product) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    // Verify vendor exists
    const vendor = await prisma.vendor.findUnique({
      where: { id: Number(vendorId) },
    });
    if (!vendor) {
      return NextResponse.json({ error: 'Vendor not found' }, { status: 404 });
    }

    // Perform transaction to save purchase and increment product inventory stock level
    const purchase = await prisma.$transaction(async (tx) => {
      // 1. Increment product inventory
      await tx.product.update({
        where: { id: Number(productId) },
        data: { inventory: { increment: qtyVal } },
      });

      const unitPriceVal = body.unitPrice !== undefined && body.unitPrice !== '' && !isNaN(Number(body.unitPrice)) ? Number(body.unitPrice) : null;
      const purchaseRecord = await (tx.purchase as any).create({
        data: {
          date: date ? parseDateAsNoonUtc(date) : new Date(),
          productId: Number(productId),
          vendorId: Number(vendorId),
          quantity: qtyVal,
          unitPrice: unitPriceVal,
          discountPercent: discountPercentVal,
          extraCharges: extraChargesVal,
          totalAmount: amountVal,
          purchaseGroup: groupCode,
        },
      });

      return purchaseRecord;
    }, { maxWait: 10000, timeout: 30000 });

    // Create Audit Log
    await prisma.auditLog.create({
      data: {
        userId: currentUser.id,
        action: 'CREATE_PURCHASE_SUCCESS',
        meta: { purchaseId: purchase.id, purchaseGroup: groupCode, productId, vendorId, quantity: qtyVal, discountPercent: discountPercentVal, extraCharges: extraChargesVal, totalAmount: amountVal },
      },
    });

    return NextResponse.json(purchase, { status: 201 });
  } catch (error: any) {
    console.error('Create purchase error:', error);
    return NextResponse.json({ error: 'Failed to save purchase' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const currentUser = await getUserFromReq(req);
    if (!currentUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Reverting/deleting a purchase record is restricted to ADMIN
    if (currentUser.role !== Role.ADMIN) {
      return NextResponse.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
    }

    await ensurePurchaseColumnExist();

    const { searchParams } = new URL(req.url);
    const purchaseId = searchParams.get('id');
    const groupParam = searchParams.get('group');
    const idsParam = searchParams.get('ids');

    if (!purchaseId && !groupParam && !idsParam) {
      return NextResponse.json({ error: 'Purchase ID or Group is required' }, { status: 400 });
    }

    let recordsToDelete: any[] = [];

    if (groupParam) {
      recordsToDelete = await (prisma.purchase as any).findMany({
        where: { purchaseGroup: groupParam },
      });
    } else if (idsParam) {
      const idsArr = idsParam.split(',').map(n => Number(n.trim())).filter(n => !isNaN(n));
      recordsToDelete = await prisma.purchase.findMany({
        where: { id: { in: idsArr } },
      });
    } else if (purchaseId) {
      const single: any = await prisma.purchase.findUnique({
        where: { id: Number(purchaseId) },
      });
      if (single) {
        if (single.purchaseGroup) {
          recordsToDelete = await (prisma.purchase as any).findMany({
            where: { purchaseGroup: single.purchaseGroup },
          });
        } else {
          recordsToDelete = [single];
        }
      }
    }

    if (recordsToDelete.length === 0) {
      return NextResponse.json({ error: 'No purchase records found to delete' }, { status: 404 });
    }

    // Perform transaction to deduct stock and remove purchase records in parallel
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
    }, { maxWait: 10000, timeout: 30000 });

    await prisma.auditLog.create({
      data: {
        userId: currentUser.id,
        action: 'DELETE_PURCHASE_SUCCESS',
        meta: { deletedCount: recordsToDelete.length, ids: recordsToDelete.map(r => r.id), group: groupParam },
      },
    });

    return NextResponse.json({ message: 'Purchase record(s) deleted and stock updated successfully' });
  } catch (error: any) {
    console.error('Delete purchase error:', error);
    return NextResponse.json({ error: error.message || 'Failed to delete purchase record' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const currentUser = await getUserFromReq(req);
    if (!currentUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Editing purchase record is restricted ONLY to ADMIN
    if (currentUser.role !== Role.ADMIN) {
      return NextResponse.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
    }

    await ensurePurchaseColumnExist();

    const body = await req.json();

    // Handle batch/group update (multiple items)
    if (Array.isArray(body.items) && body.items.length > 0) {
      const { purchaseGroup, id, ids, date, vendorId } = body;

      let oldRecords: any[] = [];
      if (ids && Array.isArray(ids) && ids.length > 0) {
        const idsArr = ids.map(Number).filter(n => !isNaN(n));
        if (idsArr.length > 0) {
          oldRecords = await prisma.purchase.findMany({
            where: { id: { in: idsArr } },
          });
        }
      }

      if (oldRecords.length === 0 && purchaseGroup && typeof purchaseGroup === 'string' && purchaseGroup.trim() !== '') {
        oldRecords = await (prisma.purchase as any).findMany({
          where: { purchaseGroup: purchaseGroup.trim() },
        });
      }

      if (oldRecords.length === 0 && id && !isNaN(Number(id))) {
        const oldSingle: any = await prisma.purchase.findUnique({
          where: { id: Number(id) },
        });
        if (oldSingle) {
          if (oldSingle.purchaseGroup) {
            oldRecords = await (prisma.purchase as any).findMany({
              where: { purchaseGroup: oldSingle.purchaseGroup },
            });
          } else {
            oldRecords = [oldSingle];
          }
        }
      }

      let groupCode = (purchaseGroup && typeof purchaseGroup === 'string' && purchaseGroup.startsWith('pg_')) ? purchaseGroup : undefined;
      if (!groupCode && oldRecords.length > 0 && oldRecords[0].purchaseGroup && oldRecords[0].purchaseGroup.startsWith('pg_')) {
        groupCode = oldRecords[0].purchaseGroup;
      }
      if (!groupCode) {
        groupCode = `pg_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      }

      const purchaseDataToCreate: any[] = [];
      const incMap = new Map<number, number>();
      for (const item of body.items) {
        const { productId, quantity, totalAmount } = item;
        const extraChargesVal = Math.round(Number(item.extraCharges) || 0);
        const discountPercentVal = Number(item.discountPercent) || 0;
        const qtyVal = Number(quantity);
        const amountVal = Math.round(Number(totalAmount));

        if (!productId || isNaN(qtyVal) || qtyVal <= 0 || isNaN(amountVal) || amountVal < 0) {
          throw new Error('Invalid item details: Product, Quantity (>0), and Total Amount are required');
        }

        const pId = Number(productId);
        incMap.set(pId, (incMap.get(pId) || 0) + qtyVal);

        const unitPriceVal = item.unitPrice !== undefined && item.unitPrice !== '' && !isNaN(Number(item.unitPrice)) ? Number(item.unitPrice) : null;

        purchaseDataToCreate.push({
          date: date ? parseDateAsNoonUtc(date) : new Date(),
          productId: pId,
          vendorId: Number(vendorId || body.vendorId),
          quantity: qtyVal,
          unitPrice: unitPriceVal,
          discountPercent: discountPercentVal,
          extraCharges: extraChargesVal,
          totalAmount: amountVal,
          purchaseGroup: groupCode,
        });
      }

      await prisma.$transaction(async (tx) => {
        // Calculate net stock difference for each product to minimize DB operations
        const netStockMap = new Map<number, number>();

        // Revert old quantities
        for (const oldRec of oldRecords) {
          netStockMap.set(oldRec.productId, (netStockMap.get(oldRec.productId) || 0) - oldRec.quantity);
        }

        // Add new quantities
        for (const newRec of purchaseDataToCreate) {
          netStockMap.set(newRec.productId, (netStockMap.get(newRec.productId) || 0) + newRec.quantity);
        }

        // Delete old records
        if (oldRecords.length > 0) {
          await tx.purchase.deleteMany({
            where: { id: { in: oldRecords.map((r) => r.id) } },
          });
        }

        // Apply net stock updates only when net difference is non-zero
        const stockUpdates: Promise<any>[] = [];
        for (const [pId, netDiff] of netStockMap.entries()) {
          if (netDiff !== 0) {
            stockUpdates.push(
              tx.product.update({
                where: { id: pId },
                data: { inventory: { increment: netDiff } },
              })
            );
          }
        }
        if (stockUpdates.length > 0) {
          await Promise.all(stockUpdates);
        }

        // Bulk insert new purchase records in 1 single SQL query
        await tx.purchase.createMany({
          data: purchaseDataToCreate,
        });
      }, { maxWait: 10000, timeout: 30000 });

      const updatedRecords = await prisma.purchase.findMany({
        where: { purchaseGroup: groupCode },
        include: { product: true, vendor: true },
      });

      // Create Audit Log
      await prisma.auditLog.create({
        data: {
          userId: currentUser.id,
          action: 'UPDATE_PURCHASE_GROUP_SUCCESS',
          meta: { groupCode, count: updatedRecords.length },
        },
      });

      return NextResponse.json(updatedRecords);
    }

    // Single item update fallback
    const { id, date, productId, vendorId, quantity, totalAmount } = body;
    const extraChargesVal = Math.round(Number(body.extraCharges) || 0);
    const discountPercentVal = Number(body.discountPercent) || 0;

    const qtyVal = Number(quantity);
    const amountVal = Math.round(Number(totalAmount));

    if (!id || !productId || !vendorId || isNaN(qtyVal) || qtyVal <= 0 || isNaN(amountVal) || amountVal < 0) {
      return NextResponse.json(
        { error: 'Purchase ID, Product ID, Vendor ID, valid quantity (>0), and total amount (>=0) are required' },
        { status: 400 }
      );
    }

    // Find existing purchase record
    const oldPurchase = await prisma.purchase.findUnique({
      where: { id: Number(id) },
    });
    if (!oldPurchase) {
      return NextResponse.json({ error: 'Purchase record not found' }, { status: 404 });
    }

    const groupCode = body.purchaseGroup || (oldPurchase as any).purchaseGroup || `pg_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

    // Perform transaction to update purchase and adjust inventory
    const updatedPurchase = await prisma.$transaction(async (tx) => {
      if (oldPurchase.productId === Number(productId)) {
        const qtyDiff = qtyVal - oldPurchase.quantity;
        if (qtyDiff !== 0) {
          await tx.product.update({
            where: { id: Number(productId) },
            data: { inventory: { increment: qtyDiff } },
          });
        }
      } else {
        await tx.product.update({
          where: { id: oldPurchase.productId },
          data: { inventory: { decrement: oldPurchase.quantity } },
        });
        await tx.product.update({
          where: { id: Number(productId) },
          data: { inventory: { increment: qtyVal } },
        });
      }

      const unitPriceVal = body.unitPrice !== undefined && body.unitPrice !== '' && !isNaN(Number(body.unitPrice)) ? Number(body.unitPrice) : null;
      const record = await (tx.purchase as any).update({
        where: { id: Number(id) },
        data: {
          date: date ? parseDateAsNoonUtc(date) : new Date(),
          productId: Number(productId),
          vendorId: Number(vendorId),
          quantity: qtyVal,
          unitPrice: unitPriceVal,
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

      return record;
    }, { maxWait: 10000, timeout: 30000 });

    // Create Audit Log
    await prisma.auditLog.create({
      data: {
        userId: currentUser.id,
        action: 'UPDATE_PURCHASE_SUCCESS',
        meta: { purchaseId: updatedPurchase.id, productId, vendorId, quantity: qtyVal, discountPercent: discountPercentVal, extraCharges: extraChargesVal, totalAmount: amountVal },
      },
    });

    return NextResponse.json(updatedPurchase);
  } catch (error: any) {
    console.error('Update purchase error:', error);
    return NextResponse.json({ error: error.message || 'Failed to update purchase record' }, { status: 500 });
  }
}
