'use client';

import React, { useState, useMemo } from 'react';
import { 
  FiPlus, 
  FiTrash2, 
  FiPrinter, 
  FiRefreshCw, 
  FiCalendar, 
  FiSearch,
  FiUser,
  FiPhone,
  FiMapPin,
  FiX
} from 'react-icons/fi';

interface Product {
  id: number;
  serialNumber: string;
  name: string;
  purchasePrice: number;
  sellingPrice: number;
  gstRate: number;
  unit: string;
  productFrom: 'RE' | 'PHD';
  inventory: number;
}

interface QuotationItem {
  id: string;
  productName: string;
  size: string;
  quantity: number;
  unit: string;
  mrp: number; // Rate per unit
  discount: number; // Flat discount
  imageUrl: string; // Client-side Base64 image data
}

interface QuotationTabProps {
  products: Product[];
}

export default function QuotationTab({ products = [] }: QuotationTabProps) {
  // Customer details state
  const [customer, setCustomer] = useState({
    name: '',
    mobileNumber: '',
    address: '',
    date: new Date().toISOString().split('T')[0],
  });

  // Company Selection (Branding & Logo header)
  const [companyDept, setCompanyDept] = useState<'RE' | 'PHD'>('RE');

  // Quotation items state
  const [items, setItems] = useState<QuotationItem[]>([
    { id: '1', productName: '', size: '', quantity: 1, unit: 'mtr', mrp: 0, discount: 0, imageUrl: '' }
  ]);

  // Autocomplete and search state
  const [activeDropdownRowId, setActiveDropdownRowId] = useState<string | null>(null);
  const [rowSearchText, setRowSearchText] = useState('');

  // Filter products by active company department for autocomplete suggestions
  const deptProducts = useMemo(() => {
    return products.filter((p) => p.productFrom === companyDept);
  }, [products, companyDept]);

  // Filter products by row search text
  const filteredSuggestions = useMemo(() => {
    if (!rowSearchText) return deptProducts.slice(0, 10);
    return deptProducts.filter((p) =>
      p.name.toLowerCase().includes(rowSearchText.toLowerCase()) ||
      p.serialNumber.toLowerCase().includes(rowSearchText.toLowerCase())
    ).slice(0, 10);
  }, [deptProducts, rowSearchText]);

  // Add a new empty row
  const addRow = () => {
    const nextId = (Math.max(...items.map((i) => parseInt(i.id) || 0)) + 1).toString();
    setItems([
      ...items,
      { id: nextId, productName: '', size: '', quantity: 1, unit: 'mtr', mrp: 0, discount: 0, imageUrl: '' }
    ]);
  };

  // Remove a row
  const removeRow = (id: string) => {
    if (items.length === 1) {
      // Just reset the single row if it's the only one
      setItems([{ id: '1', productName: '', size: '', quantity: 1, unit: 'mtr', mrp: 0, discount: 0, imageUrl: '' }]);
      return;
    }
    setItems(items.filter((item) => item.id !== id));
  };

  // Update a field in a specific row
  const updateRow = (id: string, field: keyof QuotationItem, value: any) => {
    setItems((prevItems) =>
      prevItems.map((item) => {
        if (item.id === id) {
          return { ...item, [field]: value };
        }
        return item;
      })
    );
  };

  // Reset the entire form
  const clearForm = () => {
    setCustomer({
      name: '',
      mobileNumber: '',
      address: '',
      date: new Date().toISOString().split('T')[0],
    });
    setItems([{ id: '1', productName: '', size: '', quantity: 1, unit: 'mtr', mrp: 0, discount: 0, imageUrl: '' }]);
    setRowSearchText('');
    setActiveDropdownRowId(null);
  };

  // Calculate totals
  const subtotal = useMemo(() => {
    return items.reduce((sum, item) => sum + (item.quantity * item.mrp), 0);
  }, [items]);

  const totalDiscount = useMemo(() => {
    return items.reduce((sum, item) => sum + ((item.discount || 0) * item.quantity), 0);
  }, [items]);

  const grandTotal = useMemo(() => {
    return subtotal - totalDiscount;
  }, [subtotal, totalDiscount]);

  // Export PDF template
  const handleExportPDF = () => {
    if (!customer.name.trim()) {
      alert('Please enter a Customer Name before exporting.');
      return;
    }

    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Pop-up blocker is preventing PDF export. Please allow popups for this site.');
      return;
    }

    const deptName = companyDept === 'RE' ? 'Raksha Enterprise (RE)' : 'PHD Curtain Sofa Fabrics';
    const quoteNo = `Q-${customer.date.replace(/-/g, '')}-${new Date().toLocaleTimeString('en-US', { hour12: false }).replace(/:/g, '').substring(0, 4)}`;

    // Build row elements
    let itemRows = '';
    items.forEach((item, idx) => {
      const rawTotal = item.quantity * item.mrp;
      const discountVal = (item.discount || 0) * item.quantity;
      const rowNet = rawTotal - discountVal;

      itemRows += `
        <tr>
          <td style="text-align: center; font-size: 12px; color: #555; vertical-align: middle;">${idx + 1}</td>
          <td style="text-align: center; vertical-align: middle; padding: 6px;">
            ${item.imageUrl ? `<img src="${item.imageUrl}" style="width: 230px; height: 130px; object-fit: cover; border-radius: 4px; border: 1px solid #e5e7eb; display: block; margin: 0 auto;" />` : `<div style="font-size: 10px; color: #9ca3af;">No Image</div>`}
          </td>
          <td style="font-weight: 700; font-size: 13px; color: #111; vertical-align: middle;">${item.productName}</td>
          <td style="text-align: center; font-size: 12px; color: #555; vertical-align: middle;">${item.size || '-'}</td>
          <td style="text-align: right; font-weight: 700; font-size: 12px; vertical-align: middle;">${item.quantity} ${item.unit}</td>
          <td style="text-align: right; font-mono; font-size: 12px; vertical-align: middle;">₹${item.mrp.toFixed(2)}</td>
          <td style="text-align: right; font-mono; font-size: 12px; vertical-align: middle;">₹${rawTotal.toFixed(2)}</td>
          <td style="text-align: right; font-mono; font-size: 12px; color: #dc2626; font-weight: 600; vertical-align: middle;">₹${discountVal.toFixed(2)}</td>
          <td style="text-align: right; font-mono; font-weight: 700; font-size: 12px; color: #111; vertical-align: middle;">₹${rowNet.toFixed(2)}</td>
        </tr>
      `;
    });

    // Write premium styled letterhead template
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Quotation - ${customer.name}</title>
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Outfit:wght@500;700;850;900&display=swap" rel="stylesheet">
        <style>
          body {
            font-family: 'Inter', sans-serif;
            color: #1f2937;
            margin: 0;
            padding: 30px;
            background: #ffffff;
            -webkit-print-color-adjust: exact;
          }
          .header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            border-bottom: 2px solid #e5e7eb;
            padding-bottom: 20px;
            margin-bottom: 25px;
          }
          .brand-name {
            font-family: 'Outfit', sans-serif;
            font-size: 22px;
            font-weight: 900;
            color: #111827;
            text-transform: uppercase;
            letter-spacing: 0.5px;
          }
          .brand-sub {
            font-size: 11px;
            font-weight: 500;
            color: #6b7280;
            margin-top: 2px;
            text-transform: uppercase;
            letter-spacing: 1px;
          }
          .meta-right {
            text-align: right;
          }
          .doc-title {
            font-family: 'Outfit', sans-serif;
            font-size: 26px;
            font-weight: 900;
            color: #4f46e5;
            text-transform: uppercase;
            letter-spacing: 1px;
            margin: 0;
          }
          .meta-row {
            font-size: 12px;
            color: #4b5563;
            margin-top: 4px;
            font-weight: 500;
          }
          .meta-row strong {
            color: #111827;
          }
          .client-section {
            background: #f9fafb;
            border: 1px solid #e5e7eb;
            border-radius: 12px;
            padding: 16px;
            display: grid;
            grid-template-columns: 2fr 1fr;
            gap: 20px;
            margin-bottom: 30px;
          }
          .client-title {
            font-size: 10px;
            font-weight: 800;
            color: #9ca3af;
            text-transform: uppercase;
            letter-spacing: 1px;
            margin-bottom: 8px;
          }
          .client-name {
            font-size: 15px;
            font-weight: 700;
            color: #111827;
          }
          .client-detail {
            font-size: 12px;
            color: #4b5563;
            margin-top: 4px;
            line-height: 1.5;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 30px;
          }
          th {
            background: #f9fafb;
            color: #4b5563;
            font-size: 10px;
            font-weight: 800;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            padding: 10px 12px;
            border-bottom: 2px solid #e5e7eb;
          }
          th.right { text-align: right; }
          td {
            padding: 12px;
            border-bottom: 1px solid #f3f4f6;
            vertical-align: middle;
            color: #374151;
          }
          .totals-wrapper {
            display: flex;
            justify-content: flex-end;
            margin-top: 20px;
          }
          .totals-box {
            width: 300px;
            font-size: 13px;
          }
          .totals-row {
            display: flex;
            justify-content: space-between;
            padding: 6px 0;
            color: #4b5563;
            font-weight: 500;
          }
          .totals-row.grand {
            border-top: 2px solid #e5e7eb;
            padding-top: 12px;
            margin-top: 6px;
            font-size: 16px;
            font-weight: 900;
            color: #111827;
          }
          .grand-amount {
            color: #4f46e5;
          }
          .notes-section {
            margin-top: 50px;
            border-top: 1px dashed #e5e7eb;
            padding-top: 20px;
          }
          .notes-title {
            font-size: 11px;
            font-weight: 700;
            color: #374151;
            text-transform: uppercase;
            margin-bottom: 6px;
          }
          .notes-content {
            font-size: 11px;
            color: #6b7280;
            line-height: 1.6;
          }
          .footer {
            margin-top: 60px;
            text-align: center;
            font-size: 10px;
            color: #9ca3af;
            border-top: 1px solid #f3f4f6;
            padding-top: 15px;
          }
          @media print {
            body { padding: 10px; }
            .no-print { display: none; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <img src="${window.location.origin}/LOGO-1.jpeg" style="height: 44px; margin-bottom: 10px; display: block; border-radius: 6px;" alt="Logo" />
            <div class="brand-name">${deptName}</div>
            <div class="brand-sub">Premium Fabric Supplier</div>
          </div>
          <div class="meta-right">
            <h1 class="doc-title">Quotation</h1>
            <div class="meta-row"><strong>Quote Ref:</strong> ${quoteNo}</div>
            <div class="meta-row"><strong>Date:</strong> ${new Date(customer.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
          </div>
        </div>

        <div class="client-section">
          <div>
            <div class="client-title">Quotation For</div>
            <div class="client-name">${customer.name}</div>
            ${customer.address ? `<div class="client-detail"><strong>Address:</strong> ${customer.address}</div>` : ''}
          </div>
          <div>
            <div class="client-title">Contact Info</div>
            <div class="client-detail"><strong>Mobile:</strong> ${customer.mobileNumber || 'N/A'}</div>
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th style="width: 40px; text-align: center;">#</th>
              <th style="width: 240px; text-align: center;">Product Image</th>
              <th style="text-align: left;">Product Name</th>
              <th style="width: 80px; text-align: center;">Size</th>
              <th style="width: 100px; text-align: right;">Quantity</th>
              <th style="width: 100px; text-align: right;">MRP Rate</th>
              <th style="width: 100px; text-align: right;">Raw Total</th>
              <th style="width: 100px; text-align: right;">Discount</th>
              <th style="width: 110px; text-align: right;">Net Total</th>
            </tr>
          </thead>
          <tbody>
            ${itemRows}
          </tbody>
        </table>

        <div class="totals-wrapper">
          <div class="totals-box">
            <div class="totals-row">
              <span>Subtotal:</span>
              <span>₹${subtotal.toFixed(2)}</span>
            </div>
            <div class="totals-row" style="color: #dc2626;">
              <span>Total Discount:</span>
              <span>- ₹${totalDiscount.toFixed(2)}</span>
            </div>
            <div class="totals-row grand">
              <span>Grand Net Amount:</span>
              <span class="grand-amount">₹${grandTotal.toFixed(2)}</span>
            </div>
          </div>
        </div>

        <div class="notes-section">
          <div class="notes-title">Terms & Notes</div>
          <div class="notes-content">
            1. This quotation is valid for 30 days from the date of issue.<br />
            2. Delivery schedules and taxes will be discussed at the time of final booking.<br />
            3. This is a client-side estimated quotation generated online and does not constitute a booking receipt.
          </div>
        </div>

        <div class="footer">
          ${deptName} &middot; Generated on ${new Date().toLocaleString('en-IN')}
        </div>

        <script>
          window.onload = function() {
            window.print();
          };
        </script>
      </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in duration-300">
      {/* Quotation Intake Form (Left/Top) */}
      <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-sm p-6 lg:col-span-1 space-y-5">
        <div>
          <h3 className="text-sm font-bold text-zinc-900 uppercase tracking-wider">Quotation Form</h3>
          <p className="text-xs text-zinc-400 mt-1">Collect customer information and pick a department.</p>
        </div>

        {/* Company Switcher */}
        <div className="space-y-1.5">
          <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500">
            Select Company Letterhead
          </label>
          <div className="flex bg-zinc-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => {
                setCompanyDept('RE');
                // Clear any selected items as catalog changes
                setItems(items.map(item => ({ ...item, productName: '', mrp: 0 })));
              }}
              className={`flex-1 text-center py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                companyDept === 'RE'
                  ? 'bg-white text-zinc-900 shadow-sm border-b border-zinc-200'
                  : 'text-zinc-500 hover:text-zinc-700 hover:bg-zinc-200/50'
              }`}
            >
              Raksha Enterprise (RE)
            </button>
            <button
              type="button"
              onClick={() => {
                setCompanyDept('PHD');
                setItems(items.map(item => ({ ...item, productName: '', mrp: 0 })));
              }}
              className={`flex-1 text-center py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                companyDept === 'PHD'
                  ? 'bg-white text-zinc-900 shadow-sm border-b border-zinc-200'
                  : 'text-zinc-500 hover:text-zinc-700 hover:bg-zinc-200/50'
              }`}
            >
              Patel Home Decore (PHD)
            </button>
          </div>
        </div>

        {/* Customer Details Form */}
        <div className="space-y-4 pt-2 border-t border-zinc-100">
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
              Quote Date
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-400">
                <FiCalendar className="h-4 w-4" />
              </span>
              <input
                type="date"
                value={customer.date}
                onChange={(e) => setCustomer({ ...customer, date: e.target.value })}
                className="w-full pl-10 pr-3.5 py-2 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-colors font-medium text-zinc-800 bg-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
              Customer Name <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-400">
                <FiUser className="h-4 w-4" />
              </span>
              <input
                type="text"
                value={customer.name}
                onChange={(e) => setCustomer({ ...customer, name: e.target.value })}
                placeholder="Enter customer name..."
                className="w-full pl-10 pr-3.5 py-2 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-colors font-medium text-zinc-800 bg-white"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
              Mobile Number
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-400">
                <FiPhone className="h-4 w-4" />
              </span>
              <input
                type="text"
                value={customer.mobileNumber}
                onChange={(e) => setCustomer({ ...customer, mobileNumber: e.target.value })}
                placeholder="e.g. 9876543210"
                className="w-full pl-10 pr-3.5 py-2 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-colors font-medium text-zinc-800 font-mono bg-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
              Billing Address
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 pt-2.5 flex items-start pointer-events-none text-zinc-400">
                <FiMapPin className="h-4 w-4" />
              </span>
              <textarea
                value={customer.address}
                onChange={(e) => setCustomer({ ...customer, address: e.target.value })}
                placeholder="Enter client address (optional)..."
                rows={2}
                className="w-full pl-10 pr-3.5 py-2 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-colors font-medium text-zinc-800 bg-white resize-none"
              />
            </div>
          </div>
        </div>

        {/* Clear and Reset Actions */}
        <div className="flex pt-4 border-t border-zinc-100">
          <button
            type="button"
            onClick={clearForm}
            className="w-full flex items-center justify-center py-2 border border-zinc-200 hover:bg-zinc-50 text-zinc-500 text-xs font-bold rounded-xl transition-colors cursor-pointer text-center bg-white"
          >
            <FiRefreshCw className="mr-1.5 h-3.5 w-3.5" /> Clear / Reset Form
          </button>
        </div>
      </div>

      {/* Quotation Calculator Table (Right/Bottom) */}
      <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-sm overflow-hidden lg:col-span-2 flex flex-col">
        <div className="p-6 border-b border-zinc-100 bg-zinc-50/20 flex justify-between items-center">
          <div>
            <h3 className="text-sm font-bold text-zinc-900 uppercase tracking-wider">Quote Products list</h3>
            <p className="text-xs text-zinc-400 mt-1">Add items to quotation, manage rates, and set discounts.</p>
          </div>
          <button
            type="button"
            onClick={addRow}
            className="flex items-center px-3.5 py-1.5 text-xs font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-xl transition-all cursor-pointer"
          >
            <FiPlus className="mr-1 h-3.5 w-3.5" /> Add Row
          </button>
        </div>

        {/* Quotation Grid Table */}
        <div className="overflow-x-auto flex-1 max-h-[480px]">
          <table className="min-w-[1200px] w-full divide-y divide-zinc-100 text-left text-sm">
            <thead className="bg-zinc-50/30 text-zinc-500 font-bold uppercase tracking-wider text-[10px] border-b border-zinc-100">
              <tr>
                <th className="px-4 py-3 text-center" style={{ width: '45px' }}>#</th>
                <th className="px-4 py-3 text-center" style={{ width: '200px' }}>Image</th>
                <th className="px-4 py-3">Product Specifications</th>
                <th className="px-4 py-3" style={{ width: '110px' }}>Size</th>
                <th className="px-4 py-3 text-right" style={{ width: '80px' }}>Qty</th>
                <th className="px-4 py-3 text-center" style={{ width: '90px' }}>Unit</th>
                <th className="px-4 py-3 text-right" style={{ width: '120px' }}>MRP Rate</th>
                <th className="px-4 py-3 text-center" style={{ width: '125px' }}>Disc (₹)</th>
                <th className="px-4 py-3 text-right" style={{ width: '120px' }}>Row Net</th>
                <th className="px-4 py-3 text-center" style={{ width: '50px' }}></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 bg-white">
              {items.map((item, index) => {
                const isDropdownOpen = activeDropdownRowId === item.id;
                const rawTotal = item.quantity * item.mrp;
                const discVal = (item.discount || 0) * item.quantity;
                const rowNet = rawTotal - discVal;

                return (
                  <tr key={item.id} className="hover:bg-zinc-50/10 transition-colors">
                    {/* Index */}
                    <td className="px-4 py-3 text-center text-xs font-bold text-zinc-400">
                      {index + 1}
                    </td>

                    {/* Product Image Uploader */}
                    <td className="px-4 py-3 text-center" style={{ width: '200px' }}>
                      {item.imageUrl ? (
                        <div className="relative inline-block">
                          <img src={item.imageUrl} alt="preview" className="w-44 h-24 object-cover rounded-lg border border-zinc-200" />
                          <button
                            type="button"
                            onClick={() => updateRow(item.id, 'imageUrl', '')}
                            className="absolute -top-2 -right-2 bg-rose-500 text-white rounded-full p-1 hover:bg-rose-600 transition-colors shadow-sm cursor-pointer"
                          >
                            <FiX className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <label className="flex flex-col items-center justify-center w-44 h-24 border border-dashed border-zinc-300 rounded-lg hover:bg-zinc-50 cursor-pointer transition-colors mx-auto">
                          <FiPlus className="h-5 w-5 text-zinc-400 mb-0.5" />
                          <span className="text-[9px] text-zinc-400 font-bold uppercase tracking-wider">Add Image</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0] || null;
                              if (file) {
                                const reader = new FileReader();
                                reader.onloadend = () => {
                                  updateRow(item.id, 'imageUrl', reader.result as string);
                                };
                                reader.readAsDataURL(file);
                              }
                            }}
                          />
                        </label>
                      )}
                    </td>

                    {/* Product Name Searchable Input */}
                    <td className="px-4 py-3 relative">
                      <input
                        type="text"
                        value={item.productName}
                        placeholder="Search catalog or type custom..."
                        onFocus={() => {
                          setActiveDropdownRowId(item.id);
                          setRowSearchText(item.productName);
                        }}
                        onChange={(e) => {
                          setRowSearchText(e.target.value);
                          updateRow(item.id, 'productName', e.target.value);
                        }}
                        onBlur={() => {
                          // Tiny timeout to let clicks on dropdown autocomplete suggestions register
                          setTimeout(() => {
                            if (activeDropdownRowId === item.id) {
                              setActiveDropdownRowId(null);
                            }
                          }, 250);
                        }}
                        className="w-full px-2.5 py-1.5 border border-zinc-200 rounded-lg text-xs focus:outline-none focus:border-indigo-500 font-semibold text-zinc-800 bg-white"
                      />

                      {/* Dropdown Suggestions */}
                      {isDropdownOpen && (
                        <div className="absolute left-4 right-4 mt-1.5 bg-white border border-zinc-200 rounded-xl shadow-2xl z-[150] max-h-40 overflow-y-auto divide-y divide-zinc-100 py-1">
                          {filteredSuggestions.length === 0 ? (
                            <div className="px-4 py-3 text-[10px] text-zinc-400 font-semibold italic text-center">
                              No matching product specs. Keep typing to use custom item.
                            </div>
                          ) : (
                            filteredSuggestions.map((prod) => (
                              <button
                                key={prod.id}
                                type="button"
                                onMouseDown={() => {
                                  setItems((prevItems) =>
                                    prevItems.map((it) => {
                                      if (it.id === item.id) {
                                        return {
                                          ...it,
                                          productName: prod.name,
                                          unit: prod.unit || 'mtr',
                                          mrp: prod.sellingPrice || 0,
                                        };
                                      }
                                      return it;
                                    })
                                  );
                                  setRowSearchText(prod.name);
                                  setActiveDropdownRowId(null);
                                }}
                                className="w-full px-4 py-2 text-left text-xs hover:bg-indigo-50/70 text-zinc-800 transition-colors flex justify-between items-center font-semibold cursor-pointer"
                              >
                                <span>{prod.name} <span className="text-[10px] font-mono text-zinc-400">#{prod.serialNumber}</span></span>
                                <span className="text-[10px] text-indigo-600 bg-indigo-50/50 px-1.5 py-0.5 rounded-md">₹{(prod.sellingPrice || 0).toFixed(2)} / {prod.unit}</span>
                              </button>
                            ))
                          )}
                        </div>
                      )}
                    </td>

                    {/* Size */}
                    <td className="px-4 py-3">
                      <input
                        type="text"
                        value={item.size}
                        placeholder="e.g. 5x7"
                        onChange={(e) => updateRow(item.id, 'size', e.target.value)}
                        className="w-full px-2.5 py-1.5 border border-zinc-200 rounded-lg text-xs focus:outline-none focus:border-indigo-500 font-medium text-zinc-800 bg-white"
                      />
                    </td>

                    {/* Quantity */}
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        min="1"
                        value={item.quantity}
                        onChange={(e) => updateRow(item.id, 'quantity', Math.max(1, Number(e.target.value)))}
                        className="w-full px-2 py-1.5 border border-zinc-200 rounded-lg text-xs focus:outline-none focus:border-indigo-500 text-right font-bold text-zinc-800 bg-white font-mono"
                      />
                    </td>

                    {/* Unit */}
                    <td className="px-4 py-3">
                      <input
                        type="text"
                        value={item.unit}
                        placeholder="mtr"
                        onChange={(e) => updateRow(item.id, 'unit', e.target.value)}
                        className="w-full px-2.5 py-1.5 border border-zinc-200 rounded-lg text-xs focus:outline-none focus:border-indigo-500 text-center font-semibold text-zinc-800 bg-white"
                      />
                    </td>

                    {/* MRP Rate */}
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={item.mrp || ''}
                        placeholder="0.00"
                        onChange={(e) => updateRow(item.id, 'mrp', Math.max(0, Number(e.target.value)))}
                        className="w-full px-2 py-1.5 border border-zinc-200 rounded-lg text-xs focus:outline-none focus:border-indigo-500 text-right font-bold text-zinc-800 bg-white font-mono"
                      />
                    </td>

                    {/* Discount Flat */}
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        min="0"
                        value={item.discount || ''}
                        placeholder="0.00"
                        onChange={(e) => updateRow(item.id, 'discount', Math.max(0, Number(e.target.value)))}
                        className="w-full px-2 py-1.5 border border-zinc-200 rounded-lg text-xs focus:outline-none focus:border-indigo-500 text-center font-bold text-rose-600 bg-white font-mono"
                      />
                    </td>

                    {/* Row Net Total */}
                    <td className="px-4 py-3 text-right font-mono font-bold text-zinc-900 text-xs">
                      ₹{rowNet.toFixed(2)}
                    </td>

                    {/* Remove Action */}
                    <td className="px-4 py-3 text-center">
                      <button
                        type="button"
                        onClick={() => removeRow(item.id)}
                        className="text-zinc-400 hover:text-rose-600 p-1 rounded transition-colors cursor-pointer"
                        title="Remove row"
                      >
                        <FiTrash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Quotation Summary Card & Print Action */}
        <div className="p-6 bg-zinc-50/50 border-t border-zinc-100 flex flex-wrap justify-between items-center gap-6">
          <div className="flex space-x-6 text-sm">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block mb-0.5">Subtotal</span>
              <span className="font-mono font-bold text-zinc-700">₹{subtotal.toFixed(2)}</span>
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-rose-400 block mb-0.5">Total Discount</span>
              <span className="font-mono font-bold text-rose-600">- ₹{totalDiscount.toFixed(2)}</span>
            </div>
            <div className="border-l border-zinc-200 pl-6">
              <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-400 block mb-0.5">Grand Net Total</span>
              <span className="font-mono font-extrabold text-indigo-600 text-base">₹{grandTotal.toFixed(2)}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleExportPDF}
            className="flex items-center justify-center px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow transition-colors cursor-pointer w-full sm:w-auto"
          >
            <FiPrinter className="mr-1.5 h-4 w-4" /> Export PDF / Print
          </button>
        </div>
      </div>
    </div>
  );
}
