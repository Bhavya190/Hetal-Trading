import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getUserFromReq } from '@/lib/auth';
import { Role } from '@prisma/client';
import { parseDateAsNoonUtc } from '@/lib/dateUtils';

export const dynamic = 'force-dynamic';

let isTableChecked = true;

async function ensureVendorPaymentTableExist() {
  if (isTableChecked) return;
  try {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "VendorPayment" (
        "id" SERIAL PRIMARY KEY,
        "vendor_id" INTEGER NOT NULL REFERENCES "Vendor"("id") ON DELETE CASCADE,
        "amount" DOUBLE PRECISION NOT NULL,
        "payment_type" TEXT NOT NULL DEFAULT 'Cash',
        "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "summary" TEXT NOT NULL DEFAULT '',
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);
    await prisma.$executeRawUnsafe(`
      CREATE INDEX IF NOT EXISTS "VendorPayment_vendor_id_idx" ON "VendorPayment"("vendor_id");
    `);
    isTableChecked = true;
  } catch (err) {
    console.warn('Auto-create VendorPayment table note:', err);
  }
}

export async function GET(req: NextRequest) {
  try {
    const currentUser = await getUserFromReq(req);
    if (!currentUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await ensureVendorPaymentTableExist();

    const { searchParams } = new URL(req.url);
    const vendorId = searchParams.get('vendorId');

    const filter: any = {};
    if (vendorId) {
      filter.vendorId = Number(vendorId);
    }

    if ((prisma as any).vendorPayment?.findMany) {
      const payments = await (prisma as any).vendorPayment.findMany({
        where: filter,
        include: {
          vendor: true,
        },
        orderBy: { date: 'desc' },
      });
      return NextResponse.json(payments);
    }

    // Direct raw SQL query fallback
    let sql = `
      SELECT vp."id", vp."vendor_id" as "vendorId", vp."amount", vp."payment_type" as "paymentType", vp."date", vp."summary", vp."createdAt",
             json_build_object('id', v."id", 'name', v."name", 'mobileNumber', v."mobile_number", 'address', v."address") as "vendor"
      FROM "VendorPayment" vp
      JOIN "Vendor" v ON vp."vendor_id" = v."id"
    `;
    const params: any[] = [];
    if (vendorId) {
      sql += ` WHERE vp."vendor_id" = $1`;
      params.push(Number(vendorId));
    }
    sql += ` ORDER BY vp."date" DESC`;
    const payments: any = await prisma.$queryRawUnsafe(sql, ...params);
    return NextResponse.json(payments);
  } catch (error: any) {
    console.error('Fetch vendor payments error:', error);
    return NextResponse.json({ error: 'Failed to fetch vendor payments' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const currentUser = await getUserFromReq(req);
    if (!currentUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (
      currentUser.role !== Role.ADMIN &&
      currentUser.role !== Role.ACCOUNTANT
    ) {
      return NextResponse.json({ error: 'Forbidden: Admin or Accountant access required' }, { status: 403 });
    }

    await ensureVendorPaymentTableExist();

    const body = await req.json();
    const { vendorId, amount, paymentType, date, summary } = body;
    const paymentAmount = Number(amount);

    if (!vendorId || isNaN(paymentAmount) || paymentAmount <= 0) {
      return NextResponse.json(
        { error: 'Vendor ID and a valid positive payment amount are required' },
        { status: 400 }
      );
    }

    // Verify vendor exists
    const vendor = await prisma.vendor.findUnique({
      where: { id: Number(vendorId) },
    });
    if (!vendor) {
      return NextResponse.json({ error: 'Vendor profile not found' }, { status: 404 });
    }

    let payment: any;
    if ((prisma as any).vendorPayment?.create) {
      payment = await (prisma as any).vendorPayment.create({
        data: {
          vendorId: Number(vendorId),
          amount: Math.round(paymentAmount),
          paymentType: paymentType || 'Cash',
          date: date ? parseDateAsNoonUtc(date) : new Date(),
          summary: summary || '',
        },
      });
    } else {
      const insertSql = `
        INSERT INTO "VendorPayment" ("vendor_id", "amount", "payment_type", "date", "summary", "createdAt")
        VALUES ($1, $2, $3, $4, $5, NOW())
        RETURNING "id", "vendor_id" as "vendorId", "amount", "payment_type" as "paymentType", "date", "summary", "createdAt"
      `;
      const rows: any = await prisma.$queryRawUnsafe(
        insertSql,
        Number(vendorId),
        Math.round(paymentAmount),
        paymentType || 'Cash',
        date ? parseDateAsNoonUtc(date) : new Date(),
        summary || ''
      );
      payment = Array.isArray(rows) ? rows[0] : rows;
    }

    // Create Audit Log
    await prisma.auditLog.create({
      data: {
        userId: currentUser.id,
        action: 'RECORD_VENDOR_PAYMENT_SUCCESS',
        meta: {
          vendorId: Number(vendorId),
          vendorName: vendor.name,
          paymentAmount: Math.round(paymentAmount),
          paymentType: paymentType || 'Cash',
          date: date ? parseDateAsNoonUtc(date) : new Date(),
          summary: summary || '',
        },
      },
    });

    return NextResponse.json(payment, { status: 201 });
  } catch (error: any) {
    console.error('Record vendor payment error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to record vendor payment' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const currentUser = await getUserFromReq(req);
    if (!currentUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (currentUser.role !== Role.ADMIN) {
      return NextResponse.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
    }

    await ensureVendorPaymentTableExist();

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Payment ID is required' }, { status: 400 });
    }

    if ((prisma as any).vendorPayment?.delete) {
      await (prisma as any).vendorPayment.delete({
        where: { id: Number(id) },
      });
    } else {
      await prisma.$executeRawUnsafe(`DELETE FROM "VendorPayment" WHERE "id" = $1`, Number(id));
    }

    await prisma.auditLog.create({
      data: {
        userId: currentUser.id,
        action: 'DELETE_VENDOR_PAYMENT_SUCCESS',
        meta: { paymentId: Number(id) },
      },
    });

    return NextResponse.json({ message: 'Vendor payment record deleted successfully' });
  } catch (error: any) {
    console.error('Delete vendor payment error:', error);
    return NextResponse.json({ error: error.message || 'Failed to delete vendor payment' }, { status: 500 });
  }
}
