import os

# 1. Update app/api/sales/route.ts
path_sales = r'c:\Bhavya\Office\Accounts\app\api\sales\route.ts'
with open(path_sales, 'r', encoding='utf-8') as f:
    sales_content = f.read()

# Replace timeout options in sales/route.ts
sales_content = sales_content.replace(
    "      { timeout: 30000 } // 30 second timeout as safety net for large batches",
    "      { maxWait: 10000, timeout: 30000 }"
)
sales_content = sales_content.replace(
    "      }, { timeout: 30000 });",
    "      }, { maxWait: 10000, timeout: 30000 });"
)
sales_content = sales_content.replace(
    "      }, { timeout: 15000 });",
    "      }, { maxWait: 10000, timeout: 30000 });"
)
sales_content = sales_content.replace(
    """            }
          }
        }
      });""",
    """            }
          }
        }
      }, { maxWait: 10000, timeout: 30000 });"""
)
sales_content = sales_content.replace(
    """        // Delete sale
        await tx.sales.delete({
          where: { id: rec.id }
        });
      }
    });""",
    """        // Delete sale
        await tx.sales.delete({
          where: { id: rec.id }
        });
      }
    }, { maxWait: 10000, timeout: 30000 });"""
)

with open(path_sales, 'w', encoding='utf-8') as f:
    f.write(sales_content)
print("Updated app/api/sales/route.ts")

# 2. Update app/api/sales/bulk/route.ts
path_bulk = r'c:\Bhavya\Office\Accounts\app\api\sales\bulk\route.ts'
with open(path_bulk, 'r', encoding='utf-8') as f:
    bulk_content = f.read()

bulk_content = bulk_content.replace(
    "      return { sale, ledgerEntry };\n    });",
    "      return { sale, ledgerEntry };\n    }, { maxWait: 10000, timeout: 30000 });"
)

with open(path_bulk, 'w', encoding='utf-8') as f:
    f.write(bulk_content)
print("Updated app/api/sales/bulk/route.ts")

# 3. Update app/api/ledgers/route.ts
path_ledgers = r'c:\Bhavya\Office\Accounts\app\api\ledgers\route.ts'
with open(path_ledgers, 'r', encoding='utf-8') as f:
    ledgers_content = f.read()

ledgers_content = ledgers_content.replace(
    "      return ledgerEntry;\n    });",
    "      return ledgerEntry;\n    }, { maxWait: 10000, timeout: 30000 });"
)

with open(path_ledgers, 'w', encoding='utf-8') as f:
    f.write(ledgers_content)
print("Updated app/api/ledgers/route.ts")

# 4. Update app/api/clients/payment/route.ts
path_payment = r'c:\Bhavya\Office\Accounts\app\api\clients\payment\route.ts'
with open(path_payment, 'r', encoding='utf-8') as f:
    payment_content = f.read()

payment_content = payment_content.replace(
    "      return { ledgerEntry, remainingPayment };\n    });",
    "      return { ledgerEntry, remainingPayment };\n    }, { maxWait: 10000, timeout: 30000 });"
)

with open(path_payment, 'w', encoding='utf-8') as f:
    f.write(payment_content)
print("Updated app/api/clients/payment/route.ts")
