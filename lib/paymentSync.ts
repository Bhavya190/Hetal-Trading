import { prisma } from '@/lib/prisma';

export async function syncClientPayments(targetClientId?: number) {
  try {
    const clients = targetClientId
      ? [{ id: Number(targetClientId) }]
      : await prisma.client.findMany({ select: { id: true } });

    for (const client of clients) {
      for (const department of ['RE', 'PHD'] as const) {
        // 1. Fetch all sales for this client & department ordered by date ASC, id ASC
        const sales = await prisma.sales.findMany({
          where: {
            clientId: client.id,
            product: {
              productFrom: department,
            },
          },
          include: {
            product: true,
          },
          orderBy: [
            { date: 'asc' },
            { id: 'asc' },
          ],
        });

        if (sales.length === 0) continue;

        // 2. Fetch all CREDIT ledgers (payments & manual credits) for this client & department
        const creditLedgers = await prisma.ledger.findMany({
          where: {
            clientId: client.id,
            type: 'CREDIT',
            department: department,
          },
          orderBy: [
            { date: 'asc' },
            { id: 'asc' },
          ],
        });

        let totalCredits = creditLedgers.reduce((sum, l) => sum + (l.amount || 0), 0);

        // 3. Group sales by billNumber so multi-item bills receive payment consistently
        const billMap = new Map<string, typeof sales>();
        for (const sale of sales) {
          const key = sale.billNumber || `SALE-${sale.id}`;
          if (!billMap.has(key)) {
            billMap.set(key, []);
          }
          billMap.get(key)!.push(sale);
        }

        // Iterate through each bill in order of earliest item date
        for (const [billNum, billSales] of billMap.entries()) {
          const billTotal = billSales.reduce((sum, s) => sum + (s.amount + s.extraCharges), 0);

          let allocatedToBill = 0;
          if (totalCredits >= billTotal) {
            allocatedToBill = billTotal;
            totalCredits -= billTotal;
          } else if (totalCredits > 0) {
            allocatedToBill = totalCredits;
            totalCredits = 0;
          } else {
            allocatedToBill = 0;
          }

          const billFullyPaid = allocatedToBill >= billTotal && billTotal > 0;

          // Distribute allocatedToBill across items in bill
          let remainingBillAlloc = allocatedToBill;
          for (let i = 0; i < billSales.length; i++) {
            const item = billSales[i];
            const itemTotal = item.amount + item.extraCharges;
            let itemReceived = 0;

            if (billFullyPaid) {
              itemReceived = itemTotal;
            } else if (remainingBillAlloc >= itemTotal) {
              itemReceived = itemTotal;
              remainingBillAlloc -= itemTotal;
            } else if (remainingBillAlloc > 0) {
              itemReceived = remainingBillAlloc;
              remainingBillAlloc = 0;
            } else {
              itemReceived = 0;
            }

            const itemIsPaid = billFullyPaid || (itemReceived >= itemTotal && itemTotal > 0);

            // Update in DB if changed
            if (item.receivedAmount !== itemReceived || item.isPaid !== itemIsPaid) {
              await prisma.sales.update({
                where: { id: item.id },
                data: {
                  receivedAmount: itemReceived,
                  isPaid: itemIsPaid,
                },
              });
            }
          }
        }
      }
    }
  } catch (error) {
    console.error('Error in syncClientPayments:', error);
  }
}
