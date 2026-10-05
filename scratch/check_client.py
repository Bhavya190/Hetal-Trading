import os
import psycopg2

db_url = "postgresql://postgres.nuafcsiyaoizteykfnkw:QHP4Z%25knnMP%21_QQ@aws-1-ap-southeast-2.pooler.supabase.com:5432/postgres"

conn = psycopg2.connect(db_url)
cur = conn.cursor()

# Find client
cur.execute("SELECT id, name FROM \"Client\" WHERE name ILIKE '%7 PLY%';")
clients = cur.fetchall()
print("Clients found:", clients)

for client in clients:
    client_id = client[0]
    print(f"\n--- Client ID: {client_id}, Name: {client[1]} ---")
    
    # Fetch ledgers
    cur.execute("SELECT id, type, department, amount, summary, date FROM \"Ledger\" WHERE client_id = %s ORDER BY date ASC;", (client_id,))
    ledgers = cur.fetchall()
    print(f"Ledgers ({len(ledgers)}):")
    total_credit_ledgers = 0
    for l in ledgers:
        print(" ", [str(x).encode('ascii', 'replace').decode('ascii') for x in l])
        if l[1] == 'CREDIT':
            total_credit_ledgers += l[3]
    print("Total Credit Ledgers:", total_credit_ledgers)
    
    # Fetch sales
    cur.execute("""
        SELECT s.id, s.bill_number, s.amount, s.extra_charges, s.is_paid, s.received_amount, p.product_from 
        FROM "Sales" s
        JOIN "Product" p ON s.product_id = p.id
        WHERE s.client_id = %s
        ORDER BY s.date ASC;
    """, (client_id,))
    sales = cur.fetchall()
    print(f"Sales ({len(sales)}):")
    total_invoiced = 0
    total_received_sales = 0
    for s in sales:
        total = s[2] + s[3]
        rec = total if s[4] else s[5]
        total_invoiced += total
        total_received_sales += rec
        print(" ", s, "Total:", total, "Received:", rec)
    print("Total Invoiced (Sales):", total_invoiced)
    print("Total Received (Sales sum):", total_received_sales)

conn.close()
