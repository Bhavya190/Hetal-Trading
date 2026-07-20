'use client';

import React from 'react';
import * as XLSX from 'xlsx';
import { FiX, FiPrinter, FiFileText } from 'react-icons/fi';

interface SaleItem {
  id: number;
  billNumber: string;
  date: string;
  quantity: number;
  amount: number;
  extraCharges: number;
  receivedAmount?: number;
  isPaid?: boolean;
  client: {
    name: string;
    mobileNumber: string;
    address: string;
    state: string;
    pincode: string;
    maxDueDays: number;
  };
  product: {
    name: string;
    serialNumber: string;
    purchasePrice: number;
    sellingPrice?: number;
    gstRate?: number;
    unit: string;
    productFrom: 'RE' | 'PHD';
  };
}

interface InvoiceModalProps {
  sales: SaleItem[];
  onClose: () => void;
}

export default function InvoiceModal({ sales, onClose }: InvoiceModalProps) {
  if (!sales || sales.length === 0) return null;

  const firstSale = sales[0];
  const client = firstSale.client;
  const billNumber = firstSale.billNumber;
  const billDate = new Date(firstSale.date).toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const department = firstSale.product.productFrom;

  const subtotal = sales.reduce((acc, item) => acc + item.amount, 0);
  const totalExtra = sales.reduce((acc, item) => acc + item.extraCharges, 0);
  const grandTotal = subtotal + totalExtra;
  const totalReceived = sales.reduce((acc, item) => acc + (item.receivedAmount || 0), 0);
  const totalDue = Math.max(0, grandTotal - totalReceived);

  const totalDays = Math.max(0, Math.floor((new Date().getTime() - new Date(firstSale.date).getTime()) / (1000 * 60 * 60 * 24)));
  const limitDays = client.maxDueDays || 30;
  const daysElapsed = firstSale.isPaid ? 0 : Math.max(0, totalDays - limitDays);

  const handlePrint = () => {
    const itemRows = sales
      .map((item) => {
        const sellingPrice = item.product.sellingPrice || item.product.purchasePrice || 0;
        const gstRate = item.product.gstRate || 18;
        const baseAmount = sellingPrice * item.quantity;
        const rawTotal = baseAmount + baseAmount * (gstRate / 100);
        const discount = Math.max(0, rawTotal - item.amount);
        const rowTotal = item.amount + item.extraCharges;
        return (
          '<tr>' +
          '<td style="padding:10px 14px;"><div style="font-weight:700;color:#111;">' + item.product.name + '</div><div style="font-size:11px;color:#888;">SKU: ' + item.product.serialNumber + '</div></td>' +
          '<td style="padding:10px 14px;text-align:right;">' + gstRate + '%</td>' +
          '<td style="padding:10px 14px;text-align:right;font-weight:700;">' + item.quantity + ' ' + item.product.unit + 's</td>' +
          '<td style="padding:10px 14px;text-align:right;color:#555;">\u20b9' + baseAmount.toFixed(2) + '</td>' +
          '<td style="padding:10px 14px;text-align:right;color:#555;">\u20b9' + rawTotal.toFixed(2) + '</td>' +
          '<td style="padding:10px 14px;text-align:right;color:#e11d48;">\u20b9' + discount.toFixed(2) + '</td>' +
          '<td style="padding:10px 14px;text-align:right;font-weight:700;color:#18181b;">\u20b9' + item.amount.toFixed(2) + '</td>' +
          '<td style="padding:10px 14px;text-align:right;color:#555;">\u20b9' + item.extraCharges.toFixed(2) + '</td>' +
          '<td style="padding:10px 14px;text-align:right;font-weight:900;">\u20b9' + rowTotal.toFixed(2) + '</td>' +
          '</tr>'
        );
      })
      .join('');

    const printWindow = window.open('', '_blank', 'width=900,height=750');
    if (!printWindow) return;

    printWindow.document.write(
      '<!DOCTYPE html><html><head><meta charset="utf-8"/>' +
      '<title>Invoice - ' + billNumber + '</title>' +
      '<style>' +
      '* { box-sizing:border-box;margin:0;padding:0; }' +
      '@page { size: A4 portrait; margin: 0; }' +
      'html, body { font-family:Arial,Helvetica,sans-serif;color:#111;background:#fff;padding:12mm 15mm;font-size:12px;margin:0;height:auto !important;min-height:0 !important;-webkit-print-color-adjust: exact; print-color-adjust: exact; }' +
      '.header { display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #e5e7eb;padding-bottom:20px;margin-bottom:24px; }' +
      '.brand-wrapper { display:flex;align-items:center;gap:12px; }' +
      '.brand-logo { height:48px;width:48px;object-fit:cover;border-radius:8px; }' +
      '.brand-text { display:flex;flex-direction:column; }' +
      '.brand-name { font-size:22px;font-weight:900;color:#1a1a1a;line-height:1.1; }' +
      '.brand-sub { font-size:11px;color:#888;margin-top:2px; }' +
      '.meta-right { text-align:right; }' +
      '.dept-badge { display:inline-block;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:1px;background:#f4f4f5;padding:4px 10px;border-radius:4px;color:#555; }' +
      '.bill-no { font-weight:700;font-size:14px;margin-top:8px; }' +
      '.bill-date { color:#888;font-size:11px;margin-top:2px; }' +
      '.client-box { background:#f9fafb;border:1px solid #e5e7eb;border-radius:10px;padding:20px 24px;margin-bottom:24px;display:flex;justify-content:space-between; }' +
      '.client-label { font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:1px;color:#aaa;margin-bottom:6px; }' +
      '.client-name { font-size:16px;font-weight:800;color:#111; }' +
      '.client-addr { color:#666;font-size:12px;margin-top:4px; }' +
      '.client-meta { text-align:right;font-size:12px;color:#555; }' +
      '.client-meta p { margin-top:4px; }' +
      '.client-meta strong { color:#111; }' +
      'table { width:100%;border-collapse:collapse;border:1px solid #e5e7eb;border-radius:8px;overflow:hidden;margin-bottom:24px; }' +
      'thead { background:#f4f4f5; }' +
      'thead th { padding:10px 14px;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;color:#777;text-align:left; }' +
      'thead th.right { text-align:right; }' +
      'tbody tr { border-top:1px solid #e5e7eb; }' +
      'tbody tr:nth-child(even) { background:#fafafa; }' +
      '.totals { display:flex;justify-content:flex-end; }' +
      '.totals-box { width:280px;font-size:13px; }' +
      '.totals-row { display:flex;justify-content:space-between;padding:5px 0;color:#555; }' +
      '.totals-row.grand { border-top:2px solid #e5e7eb;padding-top:10px;margin-top:4px;font-size:15px;font-weight:900;color:#111; }' +
      '.grand-amount { color:#059669; }' +
      '.footer { margin-top:40px;border-top:1px solid #e5e7eb;padding-top:16px;text-align:center;font-size:11px;color:#aaa; }' +
      '@media print { body { padding:12mm 15mm; margin:0; } }' +
      '<\/style><\/head><body>' +
      '<div class="header"><div class="brand-wrapper"><img src="' + window.location.origin + '/LOGO-1.jpeg" class="brand-logo" alt="Patel Home Decore Logo" /><div class="brand-text"><div class="brand-name">Patel Home Decore</div><div class="brand-sub">Enterprise Business Hub</div></div></div>' +
      '<div class="meta-right"><span class="dept-badge">' + department + ' Company<\/span><div class="bill-no">Bill No: ' + billNumber + '<\/div><div class="bill-date">Date: ' + billDate + '<\/div><\/div><\/div>' +
      '<div class="client-box"><div><div class="client-label">Billed To:<\/div><div class="client-name">' + client.name + '<\/div><div class="client-addr">' + client.address + '<\/div><div class="client-addr">' + client.state + ' - ' + client.pincode + '<\/div><\/div>' +
      '<div class="client-meta"><p><strong>Mobile:<\/strong> ' + client.mobileNumber + '<\/p><p><strong>Max Due Cycle:<\/strong> ' + client.maxDueDays + ' Days<\/p><p style="color:#dc2626;font-weight:700;"><strong>Days Elapsed:<\/strong> ' + daysElapsed + ' Days<\/p><\/div><\/div>' +
      '<table><thead><tr><th>Product Name / SKU<\/th><th class="right">GST %<\/th><th class="right">Quantity<\/th><th class="right">Amount<\/th><th class="right">Raw Total<\/th><th class="right">Discount<\/th><th class="right">Discounted Total<\/th><th class="right">Extra Charges<\/th><th class="right">Row Total<\/th><\/tr><\/thead>' +
      '<tbody>' + itemRows + '<\/tbody><\/table>' +
      '<div class="totals"><div class="totals-box">' +
      '<div class="totals-row"><span>Subtotal:<\/span><span>\u20b9' + subtotal.toFixed(2) + '<\/span><\/div>' +
      '<div class="totals-row"><span>Total Extra Charges:<\/span><span>\u20b9' + totalExtra.toFixed(2) + '<\/span><\/div>' +
      '<div class="totals-row"><span>Grand Total:<\/span><span>\u20b9' + grandTotal.toFixed(2) + '<\/span><\/div>' +
      '<div class="totals-row"><span>Received Amount:<\/span><span style="color:#059669;font-weight:700;">\u20b9' + totalReceived.toFixed(2) + '<\/span><\/div>' +
      '<div class="totals-row grand"><span>Remaining Due:<\/span><span class="grand-amount" style="color:#dc2626;">\u20b9' + totalDue.toFixed(2) + '<\/span><\/div>' +
      '<\/div><\/div>' +
      '<div class="footer">Patel Home Decore \u00b7 Generated on ' + new Date().toLocaleString('en-IN') + '</div>' +
      '<script>window.onload=function(){window.print();};<\/script>' +
      '<\/body><\/html>'
    );
    printWindow.document.close();
  };

  const handleExportExcel = () => {
    const content: (string | number)[][] = [
      ['PATEL HOME DECORE'],
      ['Company: ' + department + ' billing board'],
      ['Invoice Number: ' + billNumber],
      ['Invoice Date: ' + billDate],
      [''],
      ['CLIENT DETAILS'],
      ['Client Name: ' + client.name],
      ['Mobile Number: ' + client.mobileNumber],
      ['Billing Address: ' + client.address + ', ' + client.state + ' - ' + client.pincode],
      ['Maximum Due Days: ' + client.maxDueDays + ' days'],
      ['Days Elapsed: ' + daysElapsed + ' days'],
      [''],
      ['Product Name', 'Serial No.', 'Quantity (mtr)', 'Unit', 'Rate / Price (Rs.)', 'Extra Charges (Rs.)', 'Row Total (Rs.)'],
    ];

    sales.forEach((item) => {
      const itemTotal = item.amount + item.extraCharges;
      content.push([
        item.product.name,
        item.product.serialNumber,
        item.quantity,
        item.product.unit,
        item.product.purchasePrice,
        item.extraCharges,
        itemTotal,
      ]);
    });

    content.push(
      [''],
      ['', '', '', '', '', 'Subtotal:', subtotal],
      ['', '', '', '', '', 'Total Extra:', totalExtra],
      ['', '', '', '', '', 'Grand Total:', grandTotal]
    );

    const worksheet = XLSX.utils.aoa_to_sheet(content);
    worksheet['!cols'] = [
      { wch: 30 }, { wch: 14 }, { wch: 10 }, { wch: 8 },
      { wch: 18 }, { wch: 20 }, { wch: 15 },
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Invoice');
    XLSX.writeFile(workbook, 'Invoice_' + billNumber + '_' + client.name.replace(/\s+/g, '_') + '.xlsx');
  };

  return (
    <div className="fixed inset-0 bg-zinc-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-zinc-200 shadow-2xl w-full max-w-3xl overflow-hidden flex flex-col max-h-[90vh] animate-in fade-in zoom-in-95 duration-150">

        <div className="p-6 border-b border-zinc-200 bg-zinc-50 flex justify-between items-center">
          <div className="flex items-center space-x-2">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500"></span>
            <h4 className="text-base font-bold text-zinc-950">Invoice Generated Successfully</h4>
          </div>
          <button onClick={onClose} className="p-1 rounded-md text-zinc-400 hover:text-zinc-600 hover:bg-zinc-100 transition-colors cursor-pointer">
            <FiX className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-8 space-y-8 bg-white text-zinc-900 leading-relaxed">

          <div className="flex justify-between items-start border-b border-zinc-200 pb-6">
            <div className="flex items-center space-x-3">
              <img src="/LOGO-1.jpeg" alt="Patel Home Decore Logo" className="h-12 w-12 rounded-xl shadow-md object-cover" />
              <div>
                <h2 className="text-2xl font-extrabold text-zinc-950 tracking-tight leading-none">
                  Patel Home Decore
                </h2>
                <p className="text-xs text-zinc-500 mt-1.5 font-bold uppercase tracking-wider">Enterprise Business Hub</p>
              </div>
            </div>
            <div className="text-right">
              <span className="text-xs font-bold uppercase tracking-wider bg-zinc-100 px-2.5 py-1 rounded text-zinc-600">
                {department}
              </span>
              <p className="text-sm font-semibold text-zinc-900 mt-2">Bill No: {billNumber}</p>
              <p className="text-xs text-zinc-500">Date: {billDate}</p>
            </div>
          </div>

          <div className="bg-zinc-50/50 p-6 rounded-xl border border-zinc-200/60 grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-zinc-400 block mb-1">Billed To:</span>
              <p className="font-bold text-zinc-950 text-base">{client.name}</p>
              <p className="text-zinc-600 mt-1">{client.address}</p>
              <p className="text-zinc-600">{client.state} - {client.pincode}</p>
            </div>
            <div className="md:text-right flex flex-col justify-end space-y-1">
              <p className="text-zinc-600"><span className="font-semibold text-zinc-900">Mobile:</span> {client.mobileNumber}</p>
              <p className="text-zinc-600"><span className="font-semibold text-zinc-900">Max Due Cycle:</span> {client.maxDueDays} Days</p>
              <p className="text-rose-600 font-bold"><span className="font-semibold text-rose-600">Days Elapsed:</span> {daysElapsed} Days</p>
            </div>
          </div>

          <div className="border border-zinc-200 rounded-xl overflow-hidden">
            <table className="min-w-full divide-y divide-zinc-200 text-left text-sm">
              <thead className="bg-zinc-50 text-zinc-500 font-medium uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-6 py-3.5">Product Name / SKU</th>
                  <th className="px-6 py-3.5 text-center">GST %</th>
                  <th className="px-6 py-3.5 text-right">Quantity (mtr)</th>
                  <th className="px-6 py-3.5 text-right">Amount</th>
                  <th className="px-6 py-3.5 text-right">Raw Total</th>
                  <th className="px-6 py-3.5 text-right">Discount</th>
                  <th className="px-6 py-3.5 text-right">Discounted Total</th>
                  <th className="px-6 py-3.5 text-right">Extra Charges</th>
                  <th className="px-6 py-3.5 text-right">Row Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 bg-white text-zinc-800">
                {sales.map((item) => {
                  const sellingPrice = item.product.sellingPrice || item.product.purchasePrice || 0;
                  const gstRate = item.product.gstRate || 18;
                  const baseAmount = sellingPrice * item.quantity;
                  const rawTotal = baseAmount + baseAmount * (gstRate / 100);
                  const discount = Math.max(0, rawTotal - item.amount);
                  const rowTotal = item.amount + item.extraCharges;
                  return (
                    <tr key={item.id}>
                      <td className="px-3 py-2">
                        <div className="flex flex-col">
                          <span className="font-bold text-zinc-950">{item.product.name}</span>
                          <span className="text-xs text-zinc-400">SKU: {item.product.serialNumber}</span>
                        </div>
                      </td>
                      <td className="px-3 py-2 text-center font-mono text-xs">{gstRate}%</td>
                      <td className="px-3 py-2 text-right font-bold text-zinc-900">{item.quantity} {item.product.unit}</td>
                      <td className="px-3 py-2 text-right text-zinc-500 font-mono text-xs">₹{baseAmount.toFixed(2)}</td>
                      <td className="px-3 py-2 text-right text-zinc-500 font-mono text-xs">₹{rawTotal.toFixed(2)}</td>
                      <td className="px-3 py-2 text-right text-zinc-900 font-mono text-xs">₹{discount.toFixed(2)}</td>
                      <td className="px-3 py-2 text-right font-bold text-zinc-900 font-mono text-xs">₹{item.amount.toFixed(2)}</td>
                      <td className="px-3 py-2 text-right text-zinc-500 font-mono text-xs">₹{item.extraCharges.toFixed(2)}</td>
                      <td className="px-3 py-2 text-right font-extrabold text-zinc-900 font-mono text-xs">₹{rowTotal.toFixed(2)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex justify-end pt-4">
            <div className="w-full max-w-xs space-y-2.5 text-sm text-zinc-600">
              <div className="flex justify-between">
                <span>Subtotal:</span>
                <span className="font-medium text-zinc-900">₹{subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Total Extra Charges:</span>
                <span className="font-medium text-zinc-900">₹{totalExtra.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Grand Total:</span>
                <span className="font-bold text-zinc-900">₹{grandTotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-emerald-600 font-semibold">
                <span>Received Amount:</span>
                <span>₹{totalReceived.toFixed(2)}</span>
              </div>
              <div className="flex justify-between border-t border-zinc-200 pt-2.5 text-base font-extrabold text-zinc-950">
                <span>Remaining Due:</span>
                <span className="text-rose-650">₹{totalDue.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="p-6 border-t border-zinc-200 bg-zinc-50 flex flex-wrap justify-between items-center gap-3">
          <button onClick={onClose} className="px-4 py-2 border border-zinc-300 hover:bg-zinc-100 text-zinc-700 text-sm font-semibold rounded-lg transition-colors cursor-pointer">
            Close
          </button>
          <div className="flex space-x-3">
            <button onClick={handleExportExcel} className="flex items-center px-4 py-2 text-sm font-semibold text-zinc-700 bg-white border border-zinc-300 hover:bg-zinc-100 rounded-lg shadow-sm transition-colors cursor-pointer">
              <FiFileText className="mr-2 h-4 w-4" />
              Export Excel
            </button>
            <button onClick={handlePrint} className="flex items-center px-4 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm transition-colors cursor-pointer">
              <FiPrinter className="mr-2 h-4 w-4" />
              Print / Save PDF
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
