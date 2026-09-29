import os

# 1. Update lib/excelExport.ts
lib_path = r'c:\Bhavya\Office\Accounts\lib\excelExport.ts'
with open(lib_path, 'r', encoding='utf-8') as f:
    lib_code = f.read()

export_products_fn = """

/**
 * 6. Exports Product Specifications & Inventory Catalog to Excel.
 */
export async function exportProductsToExcel(
  products: Array<{
    id: number;
    name: string;
    serialNumber: string;
    purchasePrice: number;
    sellingPrice: number;
    gstRate?: number;
    unit?: string;
    productFrom: string;
    inventory: number;
  }>,
  departmentFilter: string = 'ALL',
  filename: string = `Products_Catalog_${new Date().toISOString().slice(0, 10)}.xlsx`
) {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet('Products Catalog');

  configureWorksheetPrintSetup(worksheet);

  const thinBorder: Partial<ExcelJS.Borders> = {
    top: { style: 'thin', color: { argb: 'E2E8F0' } },
    left: { style: 'thin', color: { argb: 'E2E8F0' } },
    bottom: { style: 'thin', color: { argb: 'E2E8F0' } },
    right: { style: 'thin', color: { argb: 'E2E8F0' } },
  };

  // Title Banner
  const titleRow = worksheet.addRow(['PRODUCT INVENTORY & SPECIFICATIONS CATALOG']);
  titleRow.height = 36;
  worksheet.mergeCells('A1:K1');
  const titleCell = titleRow.getCell(1);
  titleCell.font = { name: 'Calibri', size: 16, bold: true, color: { argb: 'FFFFFF' } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '1E1B4B' } };
  titleCell.alignment = { vertical: 'middle', horizontal: 'center' };

  // Subtitle Metadata
  const shopStr = departmentFilter === 'ALL' ? 'ALL SHOPS (RE & PHD)' : `${departmentFilter} SHOP`;
  const subRow = worksheet.addRow([
    `SHOP / DEPARTMENT: ${shopStr}  |  Total Products: ${products.length}  |  Generated On: ${new Date().toLocaleString('en-IN')}`,
  ]);
  subRow.height = 20;
  worksheet.mergeCells('A2:K2');
  const subCell = subRow.getCell(1);
  subCell.font = { name: 'Calibri', size: 10, italic: true, color: { argb: '475569' } };
  subCell.alignment = { vertical: 'middle', horizontal: 'center' };

  worksheet.addRow([]); // Blank line

  // Column Headers
  const headers = [
    'S.No.',
    'Serial / SKU',
    'Product Name',
    'Company Shop',
    'Purchase Price (₹)',
    'Selling Price (₹)',
    'GST Rate (%)',
    'Stock Quantity',
    'Unit',
    'Total Asset Value (₹)',
    'Stock Status',
  ];
  const headerRow = worksheet.addRow(headers);
  headerRow.height = 26;

  headerRow.eachCell((cell) => {
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '312E81' } };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
    cell.border = thinBorder;
  });

  headerRow.getCell(3).alignment = { vertical: 'middle', horizontal: 'left' };
  headerRow.getCell(5).alignment = { vertical: 'middle', horizontal: 'right' };
  headerRow.getCell(6).alignment = { vertical: 'middle', horizontal: 'right' };
  headerRow.getCell(10).alignment = { vertical: 'middle', horizontal: 'right' };

  let totalQtySum = 0;
  let totalAssetValueSum = 0;

  // Data Rows
  products.forEach((p, index) => {
    const qty = p.inventory || 0;
    const pPrice = p.purchasePrice || 0;
    const sPrice = p.sellingPrice || 0;
    const assetValue = qty * pPrice;

    totalQtySum += qty;
    totalAssetValueSum += assetValue;

    const statusStr = qty <= 0 ? 'OUT OF STOCK' : qty < 10 ? 'LOW STOCK' : 'IN STOCK';

    const row = worksheet.addRow([
      index + 1,
      p.serialNumber,
      p.name,
      p.productFrom,
      pPrice,
      sPrice,
      `${p.gstRate || 18}%`,
      qty,
      p.unit || 'mtr',
      assetValue,
      statusStr,
    ]);
    row.height = 20;

    const isEven = index % 2 === 0;
    const bgHex = isEven ? 'FFFFFF' : 'F8FAFC';

    row.eachCell((cell, colIndex) => {
      cell.border = thinBorder;
      cell.font = { name: 'Calibri', size: 10, color: { argb: '0F172A' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgHex } };

      if (colIndex === 1 || colIndex === 2 || colIndex === 4 || colIndex === 7 || colIndex === 8 || colIndex === 9 || colIndex === 11) {
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
      } else if (colIndex === 3) {
        cell.alignment = { vertical: 'middle', horizontal: 'left' };
        cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: '0F172A' } };
      } else if ([5, 6, 10].includes(colIndex)) {
        cell.alignment = { vertical: 'middle', horizontal: 'right' };
        cell.numFmt = '₹#,##0.00';
        cell.font = { name: 'Calibri', size: 10, bold: true, color: colIndex === 10 ? { argb: '1E1B4B' } : { argb: '334155' } };
      }

      if (colIndex === 11) {
        cell.font = { name: 'Calibri', size: 10, bold: true };
        if (statusStr === 'IN STOCK') {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'D1FAE5' } };
          cell.font.color = { argb: '065F46' };
        } else if (statusStr === 'LOW STOCK') {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FEF3C7' } };
          cell.font.color = { argb: '92400E' };
        } else {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE4E6' } };
          cell.font.color = { argb: '9F1239' };
        }
      }
    });
  });

  // Summary Row
  worksheet.addRow([]);
  const summaryRow = worksheet.addRow([
    '',
    '',
    'TOTAL PRODUCTS SUMMARY',
    `${products.length} Products`,
    '',
    '',
    '',
    totalQtySum,
    '',
    totalAssetValueSum,
    '',
  ]);
  summaryRow.height = 24;

  summaryRow.eachCell((cell, colIndex) => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'E0E7FF' } };
    cell.border = thinBorder;
    cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: '1E1B4B' } };

    if (colIndex === 3) {
      cell.alignment = { vertical: 'middle', horizontal: 'left' };
    } else if (colIndex === 4 || colIndex === 8) {
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
    } else if (colIndex === 10) {
      cell.alignment = { vertical: 'middle', horizontal: 'right' };
      cell.numFmt = '₹#,##0.00';
    }
  });

  autoFitColumns(
    worksheet,
    {
      1: 6,
      2: 16,
      3: 32,
      4: 14,
      5: 18,
      6: 18,
      7: 14,
      8: 16,
      9: 10,
      10: 22,
      11: 16,
    },
    {
      1: 8,
      3: 50,
    },
    4
  );

  await saveWorkbook(workbook, filename);
}
"""

if 'exportProductsToExcel' not in lib_code:
    lib_code += export_products_fn
    with open(lib_path, 'w', encoding='utf-8') as f:
        f.write(lib_code)
    print("Added exportProductsToExcel to lib/excelExport.ts")

# 2. Update app/admin/page.tsx
admin_path = r'c:\Bhavya\Office\Accounts\app\admin\page.tsx'
with open(admin_path, 'r', encoding='utf-8') as f:
    admin_code = f.read()

# Update import
admin_code = admin_code.replace(
    "import { exportCustomerDuesToExcel } from '@/lib/excelExport';",
    "import { exportCustomerDuesToExcel, exportProductsToExcel } from '@/lib/excelExport';"
)

# Add Export Excel button
old_admin_btn = """                <button
                  onClick={() => {
                    setEditingProduct(null);
                    setProductForm({ name: '', serialNumber: '', purchasePrice: '', sellingPrice: '', gstRate: 18, unit: 'mtr', productFrom: 'RE', inventory: '' });
                    setProductError('');
                    setIsProductModalOpen(true);
                  }}
                  className="flex items-center px-4 py-2 text-xs font-semibold text-white bg-zinc-900 hover:bg-zinc-800 rounded-xl shadow transition-all cursor-pointer whitespace-nowrap"
                >
                  <FiPlus className="mr-1.5 h-4 w-4" /> Add Product
                </button>"""

new_admin_btn = """                <button
                  type="button"
                  onClick={() => {
                    const filteredToExport = products.filter((p) => {
                      const matchesDept = productDeptTab === 'ALL' || p.productFrom === productDeptTab;
                      const matchesSearch = p.name.toLowerCase().includes(productSearchQuery.toLowerCase()) ||
                        p.serialNumber.toLowerCase().includes(productSearchQuery.toLowerCase());
                      return matchesDept && matchesSearch;
                    }).sort((a, b) => {
                      const nameComp = a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
                      if (nameComp !== 0) return nameComp;
                      return a.serialNumber.localeCompare(b.serialNumber, undefined, { numeric: true, sensitivity: 'base' });
                    });
                    exportProductsToExcel(
                      filteredToExport,
                      productDeptTab,
                      `Products_Catalog_${productDeptTab}_${new Date().toISOString().slice(0, 10)}.xlsx`
                    );
                  }}
                  className="flex items-center px-3.5 py-2 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/80 rounded-xl shadow-2xs transition-all cursor-pointer whitespace-nowrap"
                >
                  <FiDownload className="mr-1.5 h-4 w-4 text-emerald-600" /> Export Excel
                </button>
                <button
                  onClick={() => {
                    setEditingProduct(null);
                    setProductForm({ name: '', serialNumber: '', purchasePrice: '', sellingPrice: '', gstRate: 18, unit: 'mtr', productFrom: 'RE', inventory: '' });
                    setProductError('');
                    setIsProductModalOpen(true);
                  }}
                  className="flex items-center px-4 py-2 text-xs font-semibold text-white bg-zinc-900 hover:bg-zinc-800 rounded-xl shadow transition-all cursor-pointer whitespace-nowrap"
                >
                  <FiPlus className="mr-1.5 h-4 w-4" /> Add Product
                </button>"""

if old_admin_btn in admin_code:
    admin_code = admin_code.replace(old_admin_btn, new_admin_btn)
    print("Added Export Excel button to admin/page.tsx")

with open(admin_path, 'w', encoding='utf-8') as f:
    f.write(admin_code)

# 3. Update app/accountant/page.tsx
acc_path = r'c:\Bhavya\Office\Accounts\app\accountant\page.tsx'
with open(acc_path, 'r', encoding='utf-8') as f:
    acc_code = f.read()

# Update import
acc_code = acc_code.replace(
    "import { exportCustomerDuesToExcel } from '@/lib/excelExport';",
    "import { exportCustomerDuesToExcel, exportProductsToExcel } from '@/lib/excelExport';"
)

# Add Export Excel button
old_acc_header = """            <div>
              <h3 className="text-sm font-bold text-zinc-900 uppercase tracking-wider">Product Catalog</h3>
              <p className="text-xs text-zinc-400 mt-1">Manage specifications, pricing levels, and stock balances.</p>
            </div>
            <button"""

new_acc_header = """            <div>
              <h3 className="text-sm font-bold text-zinc-900 uppercase tracking-wider">Product Catalog</h3>
              <p className="text-xs text-zinc-400 mt-1">Manage specifications, pricing levels, and stock balances.</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  const sortedProducts = [...(products || [])].sort((a, b) => {
                    const nameComp = a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
                    if (nameComp !== 0) return nameComp;
                    return a.serialNumber.localeCompare(b.serialNumber, undefined, { numeric: true, sensitivity: 'base' });
                  });
                  exportProductsToExcel(
                    sortedProducts,
                    'ALL',
                    `Products_Catalog_${new Date().toISOString().slice(0, 10)}.xlsx`
                  );
                }}
                className="flex items-center px-3.5 py-2 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/80 rounded-xl shadow-2xs transition-all cursor-pointer whitespace-nowrap"
              >
                <FiDownload className="mr-1.5 h-4 w-4 text-emerald-600" /> Export Excel
              </button>
              <button"""

if old_acc_header in acc_code:
    acc_code = acc_code.replace(old_acc_header, new_acc_header)
    # Also close the extra div after Add Product button
    old_add_btn_close = """            </button>
          </div>

          {productsLoading ? ("""
    new_add_btn_close = """            </button>
            </div>
          </div>

          {productsLoading ? ("""
    acc_code = acc_code.replace(old_add_btn_close, new_add_btn_close)
    print("Added Export Excel button to accountant/page.tsx")

with open(acc_path, 'w', encoding='utf-8') as f:
    f.write(acc_code)

# 4. Update app/marketing/page.tsx
mkt_path = r'c:\Bhavya\Office\Accounts\app\marketing\page.tsx'
with open(mkt_path, 'r', encoding='utf-8') as f:
    mkt_code = f.read()

# Update import
mkt_code = mkt_code.replace(
    "import { formatCurrency, formatAmount } from '@/lib/formatters';",
    "import { formatCurrency, formatAmount } from '@/lib/formatters';\nimport { exportProductsToExcel } from '@/lib/excelExport';"
)

old_mkt_header = """            <div className="p-5 border-b border-zinc-150 flex justify-between items-center bg-zinc-50/20">
              <div>
                <h3 className="text-sm font-bold text-zinc-900 uppercase tracking-wider">Product Inventory &amp; Stock Balances</h3>
                <p className="text-xs text-zinc-400 mt-1">Live available product stock quantities across all departments.</p>
              </div>
            </div>"""

new_mkt_header = """            <div className="p-5 border-b border-zinc-150 flex flex-wrap justify-between items-center gap-3 bg-zinc-50/20">
              <div>
                <h3 className="text-sm font-bold text-zinc-900 uppercase tracking-wider">Product Inventory &amp; Stock Balances</h3>
                <p className="text-xs text-zinc-400 mt-1">Live available product stock quantities across all departments.</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const filteredToExport = products.filter((p) => {
                    const matchesDept = inventoryDeptFilter === 'ALL' || p.productFrom === inventoryDeptFilter;
                    const matchesSearch = p.name.toLowerCase().includes(inventorySearchQuery.toLowerCase()) || p.serialNumber.toLowerCase().includes(inventorySearchQuery.toLowerCase());
                    return matchesDept && matchesSearch;
                  }).sort((a, b) => {
                    const nameComp = a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
                    if (nameComp !== 0) return nameComp;
                    return a.serialNumber.localeCompare(b.serialNumber, undefined, { numeric: true, sensitivity: 'base' });
                  });
                  exportProductsToExcel(
                    filteredToExport,
                    inventoryDeptFilter,
                    `Stock_Inventory_${inventoryDeptFilter}_${new Date().toISOString().slice(0, 10)}.xlsx`
                  );
                }}
                className="flex items-center px-3.5 py-2 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/80 rounded-xl shadow-2xs transition-all cursor-pointer whitespace-nowrap"
              >
                <FiDownload className="mr-1.5 h-4 w-4 text-emerald-600" /> Export Excel
              </button>
            </div>"""

if old_mkt_header in mkt_code:
    mkt_code = mkt_code.replace(old_mkt_header, new_mkt_header)
    print("Added Export Excel button to marketing/page.tsx")

with open(mkt_path, 'w', encoding='utf-8') as f:
    f.write(mkt_code)

