import psycopg2

db_url = "postgresql://postgres.nuafcsiyaoizteykfnkw:QHP4Z%25knnMP%21_QQ@aws-1-ap-southeast-2.pooler.supabase.com:5432/postgres"

conn = psycopg2.connect(db_url)
cur = conn.cursor()

# Find purchase for DECORE ONE
cur.execute("""
    SELECT p.id, p.date, p.quantity, p.discount_percent, p.extra_charges, p.total_amount, p.purchase_group, pr.product_name, v.name
    FROM "Purchase" p
    JOIN "Product" pr ON p.product_id = pr.id
    JOIN "Vendor" v ON p.vendor_id = v.id
    WHERE pr.product_name ILIKE '%DECORE ONE%' OR v.name ILIKE '%SIGNATURE DESIGN%';
""")

purchases = cur.fetchall()
print("Purchases found:", len(purchases))
for p in purchases:
    print(p)

conn.close()
