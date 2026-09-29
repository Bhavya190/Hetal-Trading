import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getUserFromReq } from '@/lib/auth';
import { Role } from '@prisma/client';

let isColumnChecked = false;

async function ensurePurchaseColumnExist() {
  if (isColumnChecked) return;
  try {
    await prisma.$executeRawUnsafe(
      `ALTER TABLE "Purchase" ADD COLUMN IF NOT EXISTS "extra_charges" DOUBLE PRECISION DEFAULT 0;`
    );
    await prisma.$executeRawUnsafe(
      `ALTER TABLE "Purchase" ADD COLUMN IF NOT EXISTS "discount_percent" DOUBLE PRECISION DEFAULT 0;`
    );
    await prisma.$executeRawUnsafe(
      `ALTER TABLE "Purchase" ADD COLUMN IF NOT EXISTS "purchase_group" TEXT;`
    );
    await prisma.$executeRawUnsafe(
      `ALTER TABLE "Purchase" ALTER COLUMN "quantity" TYPE DOUBLE PRECISION;`
    );
    await prisma.$executeRawUnsafe(
      `ALTER TABLE "Product" ALTER COLUMN "inventory" TYPE DOUBLE PRECISION;`
    );
    isColumnChecked = true;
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
      const createdPurchases = await prisma.$transaction(async (tx) => {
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
      }, { maxWait: 10000, timeout: 30000 });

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
    const extraChargesVal = Math.round(Number(body.extraCharges)) || 0;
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
      if (purchaseGroup) {
        oldRecords = await (prisma.purchase as any).findMany({
          where: { purchaseGroup },
        });
      } else if (ids && Array.isArray(ids)) {
        oldRecords = await prisma.purchase.findMany({
          where: { id: { in: ids.map(Number) } },
        });
      } else if (id) {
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

      const groupCode = purchaseGroup || (oldRecords.length > 0 && oldRecords[0].purchaseGroup) || `pg_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

      const updatedRecords = await prisma.$transaction(async (tx) => {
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
      }, { maxWait: 10000, timeout: 30000 });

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
    const extraChargesVal = Math.round(Number(body.extraCharges)) || 0;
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

      // Update Purchase record
      const record = await (tx.purchase as any).update({
        where: { id: Number(id) },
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
