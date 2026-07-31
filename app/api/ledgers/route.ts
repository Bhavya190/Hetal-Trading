import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getUserFromReq } from '@/lib/auth';
import { Role } from '@prisma/client';

// GET list of ledger records
export async function GET(req: NextRequest) {
  try {
    const currentUser = await getUserFromReq(req);
    if (!currentUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Accessible by ADMIN, ACCOUNTANT, and MARKETING
    if (
      currentUser.role !== Role.ADMIN &&
      currentUser.role !== Role.ACCOUNTANT &&
      currentUser.role !== Role.MARKETING
    ) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const clientIdParam = searchParams.get('clientId');

    const filter: any = {};
    if (clientIdParam) {
      filter.clientId = Number(clientIdParam);
    }

    // Auto-sync missing CREDIT ledger entries for any sales marked as isPaid
    const paidSalesFilter: any = { isPaid: true };
    if (clientIdParam) {
      paidSalesFilter.clientId = Number(clientIdParam);
    }

    const paidSales = await prisma.sales.findMany({
      where: paidSalesFilter,
      include: { product: true },
    });

    for (const sale of paidSales) {
      if (!sale.billNumber) continue;
      const existingLedger = await (prisma as any).ledger.findFirst({
        where: {
          clientId: sale.clientId,
          type: 'CREDIT',
          summary: {
            contains: 'mark as paid',
          },
          AND: {
            summary: {
              contains: sale.billNumber,
            },
          },
        },
      });

      if (!existingLedger) {
        const totalSaleVal = Math.round(sale.amount + sale.extraCharges);
        const alreadyPaid = sale.receivedAmount || 0;
        const creditVal = alreadyPaid > 0 && alreadyPaid < totalSaleVal 
          ? (totalSaleVal - alreadyPaid) 
          : totalSaleVal;

        await (prisma as any).ledger.create({
          data: {
            type: 'CREDIT',
            clientId: sale.clientId,
            department: sale.product?.productFrom || 'RE',
            amount: Math.round(creditVal),
            date: sale.date || new Date(),
            summary: `mark as paid by admin | Bill #${sale.billNumber} (${sale.product?.name || 'Product'})`,
            createdBy: sale.createdBy || currentUser.id,
          },
        });
      }
    }

    const ledgers = await (prisma as any).ledger.findMany({
      where: filter,
      include: {
        client: true,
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

    return NextResponse.json(ledgers);
  } catch (error: any) {
    console.error('Fetch ledgers error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch ledger logs', details: error.message },
      { status: 500 }
    );
  }
}

// POST create manual ledger entry (CREDIT/DEBIT)
export async function POST(req: NextRequest) {
  try {
    const currentUser = await getUserFromReq(req);
    if (!currentUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (currentUser.role !== Role.ADMIN && currentUser.role !== Role.ACCOUNTANT) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { type, clientId, amount, date, summary, department } = await req.json();
    const ledgerAmount = Math.round(Number(amount));

    if (!type || !clientId || isNaN(ledgerAmount) || ledgerAmount <= 0 || !department) {
      return NextResponse.json(
        { error: 'Transaction type, valid Client ID, positive amount, and department are required' },
        { status: 400 }
      );
    }

    if (type !== 'CREDIT' && type !== 'DEBIT') {
      return NextResponse.json(
        { error: 'Type must be either CREDIT or DEBIT' },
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

    // Perform database transaction
    const result = await prisma.$transaction(async (tx) => {
      // 1. Create Ledger record
      const ledgerEntry = await (tx as any).ledger.create({
        data: {
          type,
          clientId: Number(clientId),
          amount: ledgerAmount,
          department,
          date: date ? new Date(date) : new Date(),
          summary: summary || '',
          createdBy: currentUser.id,
        },
        include: {
          client: true,
        },
      });

      let updatedSalesCount = 0;

      // 2. If it's a CREDIT (payment received from client), allocate to unpaid sales
      if (type === 'CREDIT') {
        const unpaidSales = await tx.sales.findMany({
          where: {
            clientId: Number(clientId),
            isPaid: false,
            product: {
              productFrom: department,
            },
          },
          orderBy: {
            date: 'asc',
          },
        });

        let remainingPayment = ledgerAmount;

        for (const sale of unpaidSales) {
          const saleTotal = sale.amount + sale.extraCharges;
          const alreadyPaid = (sale as any).receivedAmount || 0;
          const remainingDue = Math.max(0, saleTotal - alreadyPaid);

          if (remainingDue <= 0) {
            await tx.sales.update({
              where: { id: sale.id },
              data: { isPaid: true },
            });
            continue;
          }

          if (remainingPayment >= remainingDue) {
            await tx.sales.update({
              where: { id: sale.id },
              data: {
                receivedAmount: saleTotal,
                isPaid: true,
              } as any,
            });
            updatedSalesCount++;
            remainingPayment -= remainingDue;
          } else {
            await tx.sales.update({
              where: { id: sale.id },
              data: {
                receivedAmount: alreadyPaid + remainingPayment,
                isPaid: false,
              } as any,
            });
            updatedSalesCount++;
            remainingPayment = 0;
          }

          if (remainingPayment <= 0) {
            break;
          }
        }
      }

      // 3. Create Audit Log
      await tx.auditLog.create({
        data: {
          userId: currentUser.id,
          action: type === 'CREDIT' ? 'LEDGER_RECORD_CREDIT' : 'LEDGER_RECORD_DEBIT',
          meta: {
            ledgerId: ledgerEntry.id,
            clientId: Number(clientId),
            clientName: client.name,
            amount: ledgerAmount,
            date: date ? new Date(date) : new Date(),
            summary: summary || '',
            allocatedSalesCount: updatedSalesCount,
          },
        },
      });

      return ledgerEntry;
    });

    return NextResponse.json({
      message: 'Ledger entry recorded successfully',
      ledger: result,
    });
  } catch (error: any) {
    console.error('Create ledger error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to record ledger entry' },
      { status: 500 }
    );
  }
}
