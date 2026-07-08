import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getUserFromReq } from '@/lib/auth';
import { Role } from '@prisma/client';

// GET list of sales
export async function GET(req: NextRequest) {
  try {
    const currentUser = await getUserFromReq(req);
    if (!currentUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const startDateParam = searchParams.get('startDate');
    const endDateParam = searchParams.get('endDate');
    const departmentParam = searchParams.get('department'); // RE or PHD

    const filter: any = {};

    // Filter by department (matches product source)
    if (departmentParam === 'RE' || departmentParam === 'PHD') {
      filter.product = {
        productFrom: departmentParam,
      };
    }

    // Filter by date range
    if (startDateParam || endDateParam) {
      filter.date = {};
      if (startDateParam) {
        filter.date.gte = new Date(startDateParam);
      }
      if (endDateParam) {
        // Adjust end date to cover the entire day
        const end = new Date(endDateParam);
        end.setHours(23, 59, 59, 999);
        filter.date.lte = end;
      }
    }

    const sales = await prisma.sales.findMany({
      where: filter,
      include: {
        client: true,
        product: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
          },
        },
      },
      orderBy: { date: 'desc' },
    });

    return NextResponse.json(sales);
  } catch (error: any) {
    console.error('Fetch sales error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch sales ledger', details: error.message },
      { status: 500 }
    );
  }
}

// POST create batch sales (Generate Bill)
export async function POST(req: NextRequest) {
  try {
    const currentUser = await getUserFromReq(req);
    if (!currentUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Restrict sales creation to ACCOUNTANT and ADMIN
    if (currentUser.role !== Role.ACCOUNTANT && currentUser.role !== Role.ADMIN) {
      return NextResponse.json(
        { error: 'Forbidden: Only Accountants or Admins can record sales' },
        { status: 403 }
      );
    }

    const { billNumber, clientId, items, date } = await req.json();

    if (!billNumber || !clientId || !items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: 'Bill number, client ID, and at least one sales item are required' },
        { status: 400 }
      );
    }

    // Verify client exists
    const client = await prisma.client.findUnique({
      where: { id: Number(clientId) },
    });
    if (!client) {
      return NextResponse.json({ error: 'Client not found' }, { status: 404 });
    }

    // Check if billNumber already exists to prevent duplicate bill numbers
    const existingBill = await prisma.sales.findFirst({
      where: { billNumber },
    });
    if (existingBill) {
      return NextResponse.json(
        { error: `Bill number '${billNumber}' already exists. Use a unique bill number.` },
        { status: 400 }
      );
    }

    // Pre-fetch and validate all products BEFORE the transaction (reads outside = faster transaction)
    const validatedItems: Array<{
      productId: number;
      qtyVal: number;
      extraVal: number;
      amountVal: number;
    }> = [];

    for (const item of items) {
      const { productId, quantity, extraCharges, amount } = item;
      const qtyVal = Number(quantity);
      const extraVal = extraCharges ? Number(extraCharges) : 0;

      if (!productId || isNaN(qtyVal) || qtyVal <= 0) {
        return NextResponse.json(
          { error: 'Invalid product selection or quantity value' },
          { status: 400 }
        );
      }

      const product = await prisma.product.findUnique({
        where: { id: Number(productId) },
      });

      if (!product) {
        return NextResponse.json(
          { error: `Product with ID ${productId} not found` },
          { status: 404 }
        );
      }

      if (product.inventory < qtyVal) {
        return NextResponse.json(
          { error: `Insufficient stock for '${product.name}'. Available: ${product.inventory}` },
          { status: 400 }
        );
      }

      const amountVal = (amount !== undefined && amount !== null)
        ? Number(amount)
        : qtyVal * product.purchasePrice;

      validatedItems.push({ productId: Number(productId), qtyVal, extraVal, amountVal });
    }

    // Run transaction — now only fast write operations inside, no reads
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
      { timeout: 30000 } // 30 second timeout as safety net for large batches
    );

    // Create Audit Log
    await prisma.auditLog.create({
      data: {
        userId: currentUser.id,
        action: 'BATCH_CREATE_SALES_SUCCESS',
        meta: { billNumber, clientId, itemsCount: items.length },
      },
    });

    return NextResponse.json(createdSales, { status: 201 });
  } catch (error: any) {
    console.error('Batch create sales error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to process sales transaction' },
      { status: 500 }
    );
  }
}

// PUT toggle payment status (Paid vs Due)
export async function PUT(req: NextRequest) {
  try {
    const currentUser = await getUserFromReq(req);
    if (!currentUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (currentUser.role !== Role.ACCOUNTANT && currentUser.role !== Role.ADMIN && currentUser.role !== Role.MARKETING) {
      return NextResponse.json(
        { error: 'Forbidden: Only Accountants, Admins, or Marketing Agents can modify bills' },
        { status: 403 }
      );
    }

    const { saleId, isPaid } = await req.json();

    if (!saleId) {
      return NextResponse.json({ error: 'Sale ID is required' }, { status: 400 });
    }

    const updatedSale = await prisma.sales.update({
      where: { id: Number(saleId) },
      data: {
        isPaid: Boolean(isPaid),
      },
      include: {
        product: true,
        client: true,
      },
    });

    // Audit Log
    await prisma.auditLog.create({
      data: {
        userId: currentUser.id,
        action: 'TOGGLE_SALE_PAYMENT_STATUS',
        meta: { saleId, isPaid },
      },
    });

    return NextResponse.json(updatedSale);
  } catch (error: any) {
    console.error('Toggle payment status error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to update payment status' },
      { status: 500 }
    );
  }
}
