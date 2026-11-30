import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getUserFromReq } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const DEFAULT_BANK_DETAILS = {
  re: {
    bankName: 'HDFC Bank',
    accountNumber: '50200012345678',
    ifscCode: 'HDFC0001234',
    accountName: 'Hetal Trading Co. (RE Dept)',
    upiId: 'patelhomedecore.re@hdfcbank',
    qrPath: '/qr-re.svg',
  },
  phd: {
    bankName: 'ICICI Bank',
    accountNumber: '001105987654',
    ifscCode: 'ICIC0000011',
    accountName: 'Hetal Trading Co. (PHD Dept)',
    upiId: 'patelhomedecore.phd@icici',
    qrPath: '/qr-phd.svg',
  },
};

let isTableInitialized = true;

async function ensureBankTableExists() {
  if (isTableInitialized) return;
  try {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "BankDetails" (
        "id" INTEGER PRIMARY KEY DEFAULT 1,
        "re_bank_name" TEXT DEFAULT 'HDFC Bank',
        "re_account_number" TEXT DEFAULT '50200012345678',
        "re_ifsc_code" TEXT DEFAULT 'HDFC0001234',
        "re_account_name" TEXT DEFAULT 'Patel Home Decore (RE Dept)',
        "re_upi_id" TEXT DEFAULT 'patelhomedecore.re@hdfcbank',
        "re_qr_path" TEXT DEFAULT '/qr-re.svg',
        "phd_bank_name" TEXT DEFAULT 'ICICI Bank',
        "phd_account_number" TEXT DEFAULT '001105987654',
        "phd_ifsc_code" TEXT DEFAULT 'ICIC0000011',
        "phd_account_name" TEXT DEFAULT 'Patel Home Decore (PHD Dept)',
        "phd_upi_id" TEXT DEFAULT 'patelhomedecore.phd@icici',
        "phd_qr_path" TEXT DEFAULT '/qr-phd.svg',
        "updated_at" TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `);

    // Ensure default row 1 exists
    await prisma.$executeRawUnsafe(`
      INSERT INTO "BankDetails" (
        id, re_bank_name, re_account_number, re_ifsc_code, re_account_name, re_upi_id, re_qr_path,
        phd_bank_name, phd_account_number, phd_ifsc_code, phd_account_name, phd_upi_id, phd_qr_path
      ) VALUES (
        1, 'HDFC Bank', '50200012345678', 'HDFC0001234', 'Patel Home Decore (RE Dept)', 'patelhomedecore.re@hdfcbank', '/qr-re.svg',
        'ICICI Bank', '001105987654', 'ICIC0000011', 'Patel Home Decore (PHD Dept)', 'patelhomedecore.phd@icici', '/qr-phd.svg'
      ) ON CONFLICT (id) DO NOTHING;
    `);

    isTableInitialized = true;
  } catch (err) {
    console.warn('BankDetails table init note:', err);
  }
}

function formatBankRow(row: any) {
  if (!row) return DEFAULT_BANK_DETAILS;
  return {
    re: {
      bankName: row.re_bank_name || row.reBankName || DEFAULT_BANK_DETAILS.re.bankName,
      accountNumber: row.re_account_number || row.reAccountNumber || DEFAULT_BANK_DETAILS.re.accountNumber,
      ifscCode: row.re_ifsc_code || row.reIfscCode || DEFAULT_BANK_DETAILS.re.ifscCode,
      accountName: row.re_account_name || row.reAccountName || DEFAULT_BANK_DETAILS.re.accountName,
      upiId: row.re_upi_id || row.reUpiId || DEFAULT_BANK_DETAILS.re.upiId,
      qrPath: row.re_qr_path || row.reQrPath || DEFAULT_BANK_DETAILS.re.qrPath,
    },
    phd: {
      bankName: row.phd_bank_name || row.phdBankName || DEFAULT_BANK_DETAILS.phd.bankName,
      accountNumber: row.phd_account_number || row.phdAccountNumber || DEFAULT_BANK_DETAILS.phd.accountNumber,
      ifscCode: row.phd_ifsc_code || row.phdIfscCode || DEFAULT_BANK_DETAILS.phd.ifscCode,
      accountName: row.phd_account_name || row.phdAccountName || DEFAULT_BANK_DETAILS.phd.accountName,
      upiId: row.phd_upi_id || row.phdUpiId || DEFAULT_BANK_DETAILS.phd.upiId,
      qrPath: row.phd_qr_path || row.phdQrPath || DEFAULT_BANK_DETAILS.phd.qrPath,
    },
  };
}

export async function GET(req: NextRequest) {
  try {
    const currentUser = await getUserFromReq(req);
    if (!currentUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await ensureBankTableExists();

    const db = prisma as any;
    let bankData: any = null;

    if (db.bankDetails) {
      try {
        bankData = await db.bankDetails.findUnique({ where: { id: 1 } });
      } catch (e) {
        bankData = null;
      }
    }

    if (!bankData) {
      try {
        const rows: any[] = await prisma.$queryRawUnsafe(`SELECT * FROM "BankDetails" WHERE id = 1 LIMIT 1`);
        if (rows && rows.length > 0) {
          bankData = rows[0];
        }
      } catch (sqlErr) {
        console.error('SQL query for BankDetails failed:', sqlErr);
      }
    }

    return NextResponse.json(formatBankRow(bankData));
  } catch (error: any) {
    console.error('Error fetching bank details:', error);
    return NextResponse.json(DEFAULT_BANK_DETAILS);
  }
}

export async function PUT(req: NextRequest) {
  try {
    const currentUser = await getUserFromReq(req);
    if (!currentUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (currentUser.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden: Only admins can edit universal bank details' }, { status: 403 });
    }

    await ensureBankTableExists();

    const body = await req.json();
    const { re, phd } = body;

    const reBankName = re?.bankName || DEFAULT_BANK_DETAILS.re.bankName;
    const reAccountNumber = re?.accountNumber || DEFAULT_BANK_DETAILS.re.accountNumber;
    const reIfscCode = re?.ifscCode || DEFAULT_BANK_DETAILS.re.ifscCode;
    const reAccountName = re?.accountName || DEFAULT_BANK_DETAILS.re.accountName;
    const reUpiId = re?.upiId || DEFAULT_BANK_DETAILS.re.upiId;
    const reQrPath = re?.qrPath || DEFAULT_BANK_DETAILS.re.qrPath;

    const phdBankName = phd?.bankName || DEFAULT_BANK_DETAILS.phd.bankName;
    const phdAccountNumber = phd?.accountNumber || DEFAULT_BANK_DETAILS.phd.accountNumber;
    const phdIfscCode = phd?.ifscCode || DEFAULT_BANK_DETAILS.phd.ifscCode;
    const phdAccountName = phd?.accountName || DEFAULT_BANK_DETAILS.phd.accountName;
    const phdUpiId = phd?.upiId || DEFAULT_BANK_DETAILS.phd.upiId;
    const phdQrPath = phd?.qrPath || DEFAULT_BANK_DETAILS.phd.qrPath;

    const db = prisma as any;
    let updated: any = null;

    if (db.bankDetails) {
      try {
        updated = await db.bankDetails.upsert({
          where: { id: 1 },
          update: {
            reBankName,
            reAccountNumber,
            reIfscCode,
            reAccountName,
            reUpiId,
            reQrPath,
            phdBankName,
            phdAccountNumber,
            phdIfscCode,
            phdAccountName,
            phdUpiId,
            phdQrPath,
          },
          create: {
            id: 1,
            reBankName,
            reAccountNumber,
            reIfscCode,
            reAccountName,
            reUpiId,
            reQrPath,
            phdBankName,
            phdAccountNumber,
            phdIfscCode,
            phdAccountName,
            phdUpiId,
            phdQrPath,
          },
        });
      } catch (e) {
        updated = null;
      }
    }

    if (!updated) {
      await prisma.$executeRawUnsafe(
        `INSERT INTO "BankDetails" (
          id, re_bank_name, re_account_number, re_ifsc_code, re_account_name, re_upi_id, re_qr_path,
          phd_bank_name, phd_account_number, phd_ifsc_code, phd_account_name, phd_upi_id, phd_qr_path, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, NOW())
        ON CONFLICT (id) DO UPDATE SET
          re_bank_name = EXCLUDED.re_bank_name,
          re_account_number = EXCLUDED.re_account_number,
          re_ifsc_code = EXCLUDED.re_ifsc_code,
          re_account_name = EXCLUDED.re_account_name,
          re_upi_id = EXCLUDED.re_upi_id,
          re_qr_path = EXCLUDED.re_qr_path,
          phd_bank_name = EXCLUDED.phd_bank_name,
          phd_account_number = EXCLUDED.phd_account_number,
          phd_ifsc_code = EXCLUDED.phd_ifsc_code,
          phd_account_name = EXCLUDED.phd_account_name,
          phd_upi_id = EXCLUDED.phd_upi_id,
          phd_qr_path = EXCLUDED.phd_qr_path,
          updated_at = NOW()`,
        1, reBankName, reAccountNumber, reIfscCode, reAccountName, reUpiId, reQrPath,
        phdBankName, phdAccountNumber, phdIfscCode, phdAccountName, phdUpiId, phdQrPath
      );
    }

    // Optional audit log
    try {
      if (db.auditLog) {
        await db.auditLog.create({
          data: {
            userId: currentUser.id,
            action: 'UPDATE_BANK_DETAILS',
            meta: { re: { reBankName, reAccountNumber }, phd: { phdBankName, phdAccountNumber } },
          },
        });
      }
    } catch (auditErr) {
      // Ignore audit log error if table not ready
    }

    const responseData = {
      re: {
        bankName: reBankName,
        accountNumber: reAccountNumber,
        ifscCode: reIfscCode,
        accountName: reAccountName,
        upiId: reUpiId,
        qrPath: reQrPath,
      },
      phd: {
        bankName: phdBankName,
        accountNumber: phdAccountNumber,
        ifscCode: phdIfscCode,
        accountName: phdAccountName,
        upiId: phdUpiId,
        qrPath: phdQrPath,
      },
    };

    return NextResponse.json(responseData);
  } catch (error: any) {
    console.error('Error updating bank details:', error);
    return NextResponse.json({ error: error.message || 'Failed to update bank details' }, { status: 500 });
  }
}
