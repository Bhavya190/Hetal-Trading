import psycopg2

db_url = "postgresql://postgres.nuafcsiyaoizteykfnkw:QHP4Z%25knnMP%21_QQ@aws-1-ap-southeast-2.pooler.supabase.com:5432/postgres"

conn = psycopg2.connect(db_url)
cur = conn.cursor()

# Update row 618: extraCharges = 225.38, totalAmount = 9061.38
cur.execute("""
    UPDATE "Purchase"
    SET total_amount = 9061.38, extra_charges = 225.38
    WHERE id = 618;
""")

conn.commit()

cur.execute("""
    SELECT p.id, p.date, p.quantity, p.discount_percent, p.extra_charges, p.total_amount, p.purchase_group, pr.product_name, v.name
    FROM "Purchase" p
    JOIN "Product" pr ON p.product_id = pr.id
    JOIN "Vendor" v ON p.vendor_id = v.id
    WHERE p.id = 618;
""")

print("Updated record 618:", cur.fetchall())
conn.close()
