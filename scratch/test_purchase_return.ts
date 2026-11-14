import { prisma } from '../lib/prisma';

async function test() {
  console.log('Testing PurchaseReturn tables...');
  try {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "PurchaseReturn" (
        "id" SERIAL PRIMARY KEY,
        "credit_note_number" TEXT NOT NULL,
        "original_bill_number" TEXT,
        "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "vendor_id" INTEGER NOT NULL REFERENCES "Vendor"("id") ON DELETE CASCADE,
        "department" "Department" NOT NULL DEFAULT 'RE',
        "subtotal" DOUBLE PRECISION NOT NULL DEFAULT 0,
        "extra_charges" DOUBLE PRECISION NOT NULL DEFAULT 0,
        "extra_gst_rate" DOUBLE PRECISION NOT NULL DEFAULT 18,
        "total_amount" DOUBLE PRECISION NOT NULL,
        "reason" TEXT NOT NULL DEFAULT '',
        "created_by" UUID REFERENCES "User"("id") ON DELETE SET NULL,
        "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('PurchaseReturn table created/verified');

    await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "PurchaseReturn_credit_note_number_idx" ON "PurchaseReturn"("credit_note_number");`);
    await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "PurchaseReturn_original_bill_number_idx" ON "PurchaseReturn"("original_bill_number");`);
    await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "PurchaseReturn_vendor_id_idx" ON "PurchaseReturn"("vendor_id");`);
    await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "PurchaseReturn_date_idx" ON "PurchaseReturn"("date");`);
    await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "PurchaseReturn_department_idx" ON "PurchaseReturn"("department");`);
    console.log('PurchaseReturn indexes created/verified');

    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "PurchaseReturnItem" (
        "id" SERIAL PRIMARY KEY,
        "purchase_return_id" INTEGER NOT NULL REFERENCES "PurchaseReturn"("id") ON DELETE CASCADE,
        "product_id" INTEGER NOT NULL REFERENCES "Product"("id") ON DELETE CASCADE,
        "quantity" DOUBLE PRECISION NOT NULL DEFAULT 0,
        "purchase_price" DOUBLE PRECISION NOT NULL DEFAULT 0,
        "gst_rate" DOUBLE PRECISION NOT NULL DEFAULT 18,
        "discount_percent" DOUBLE PRECISION NOT NULL DEFAULT 0,
        "discount_amount" DOUBLE PRECISION NOT NULL DEFAULT 0,
        "raw_total" DOUBLE PRECISION NOT NULL DEFAULT 0,
        "total_amount" DOUBLE PRECISION NOT NULL
      );
    `);
    console.log('PurchaseReturnItem table created/verified');

    await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "PurchaseReturnItem_purchase_return_id_idx" ON "PurchaseReturnItem"("purchase_return_id");`);
    await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "PurchaseReturnItem_product_id_idx" ON "PurchaseReturnItem"("product_id");`);
    console.log('PurchaseReturnItem indexes created/verified');

    // Test querying
    const count = await (prisma as any).purchaseReturn.count();
    console.log('SUCCESS! Current PurchaseReturn count in DB:', count);
  } catch (err) {
    console.error('Error during test:', err);
  } finally {
    await prisma.$disconnect();
  }
}

test();
