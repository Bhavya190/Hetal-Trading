'use client';

import React from 'react';
import * as XLSX from 'xlsx';
import { exportInvoiceModalExcel } from '@/lib/excelExport';
import { FiX, FiPrinter, FiFileText } from 'react-icons/fi';
import { useBankDetails } from '@/hooks/useBankDetails';
import { formatCurrency, formatAmount } from '@/lib/formatters';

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
    hsnCode: string;
    purchasePrice: number;
    sellingPrice?: number;
    gstRate?: number;
    unit: string;
    productFrom: 'GST' | 'Expense';
  };
}

interface InvoiceModalProps {
  sales: SaleItem[];
  onClose: () => void;
}

export default function InvoiceModal({ sales, onClose }: InvoiceModalProps) {
  const { bankDetails } = useBankDetails();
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
  const deptBankDetails = department === 'GST' ? bankDetails.gst : bankDetails.expense;

  const isFirstBulk = firstSale.billNumber.startsWith('BULK') || (firstSale.product?.name || '').toLowerCase().includes('bulk');
  const displayBillNumber = isFirstBulk ? 'Bulk Monthly Entry' : `#${firstSale.billNumber}`;

  const subtotal = Math.round(sales.reduce((acc, item) => acc + item.amount, 0));
  const totalExtra = Math.round(sales.reduce((acc, item) => acc + item.extraCharges, 0));
  const grandTotal = Math.round(subtotal + totalExtra);
  const totalReceived = Math.round(sales.reduce((acc, item) => acc + (item.receivedAmount || 0), 0));
  const totalDue = Math.max(0, Math.round(grandTotal - totalReceived));

  const totalDays = Math.max(0, Math.floor((new Date().getTime() - new Date(firstSale.date).getTime()) / (1000 * 60 * 60 * 24)));
  const limitDays = client.maxDueDays || 30;
  const daysElapsed = firstSale.isPaid ? 0 : Math.max(0, totalDays - limitDays);

  const isExpense = department === 'Expense';

  const handlePrint = () => {
    const itemRows = sales
      .map((item) => {
        const isItemBulk = item.billNumber.startsWith('BULK') || (item.product?.name || '').toLowerCase().includes('bulk');
        const sellingPrice = Math.round(item.product.sellingPrice || item.product.purchasePrice || 0);
        const gstRate = isExpense ? 0 : (item.product.gstRate ?? 18);
        const baseAmount = Math.round(sellingPrice * item.quantity);
        const rawTotal = Math.round(baseAmount + baseAmount * (gstRate / 100));
        const discount = Math.max(0, Math.round(rawTotal - item.amount));
        const rowTotal = Math.round(item.amount + item.extraCharges);

        if (isItemBulk) {
          return (
            '<tr>' +
            '<td style="padding:10px 14px;"><div style="font-weight:700;color:#111;">Bulk Monthly Sale</div></td>' +
            (isExpense ? '' : '<td style="padding:10px 14px;text-align:right;">-</td>') +
            '<td style="padding:10px 14px;text-align:right;">-</td>' +
            '<td style="padding:10px 14px;text-align:right;">-</td>' +
            '<td style="padding:10px 14px;text-align:right;">-</td>' +
            '<td style="padding:10px 14px;text-align:right;">-</td>' +
            '<td style="padding:10px 14px;text-align:right;font-weight:700;color:#18181b;">\u20b9' + Math.round(item.amount) + '</td>' +
            '<td style="padding:10px 14px;text-align:right;">-</td>' +
            '<td style="padding:10px 14px;text-align:right;font-weight:900;">\u20b9' + Math.round(rowTotal) + '</td>' +
            '</tr>'
          );
        }

        return (
          '<tr>' +
          '<td style="padding:10px 14px;"><div style="font-weight:700;color:#111;">' + item.product.name + '</div>' +
          (isExpense ? '' : '<div style="font-size:11px;color:#888;">HSN: ' + item.product.hsnCode + '</div>') +
          '</td>' +
          (isExpense ? '' : '<td style="padding:10px 14px;text-align:right;">' + gstRate + '%</td>') +
          '<td style="padding:10px 14px;text-align:right;font-weight:700;">' + item.quantity + ' ' + item.product.unit + 's</td>' +
          '<td style="padding:10px 14px;text-align:right;color:#555;">\u20b9' + Math.round(baseAmount) + '</td>' +
          '<td style="padding:10px 14px;text-align:right;color:#555;">\u20b9' + Math.round(rawTotal) + '</td>' +
          '<td style="padding:10px 14px;text-align:right;color:#e11d48;">\u20b9' + Math.round(discount) + '</td>' +
          '<td style="padding:10px 14px;text-align:right;font-weight:700;color:#18181b;">\u20b9' + Math.round(item.amount) + '</td>' +
          '<td style="padding:10px 14px;text-align:right;color:#555;">\u20b9' + Math.round(item.extraCharges) + '</td>' +
          '<td style="padding:10px 14px;text-align:right;font-weight:900;">\u20b9' + Math.round(rowTotal) + '</td>' +
          '</tr>'
        );
      })
      .join('');

    const headerBrandHtml = isExpense
      ? '<div class="brand-wrapper"><div class="brand-info"><h1>Expense</h1></div></div>'
      : '<div class="brand-wrapper"><img src="' + window.location.origin + '/logo-icon.png" class="brand-logo" alt="Hetal Trading Co. Logo"/>' +
        '<div class="brand-info"><h1>Hetal Trading Co.</h1><p>Paints &bull; Water Tanks &bull; Hardware</p></div></div>';

    const headerMetaHtml = isExpense
      ? '<div class="meta-right"><div class="bill-no">Bill No: ' + billNumber + '<\/div><div class="bill-date">Date: ' + billDate + '<\/div><\/div>'
      : '<div class="meta-right"><span class="dept-badge">' + department + ' Company<\/span><div class="bill-no">Bill No: ' + billNumber + '<\/div><div class="bill-date">Date: ' + billDate + '<\/div><\/div>';

    const footerHtml = isExpense
      ? '<div class="footer">Expense \u00b7 Generated on ' + new Date().toLocaleString('en-IN') + '</div>'
      : '<div class="footer">Hetal Trading Co. \u00b7 Paints \u2022 Water Tanks \u2022 Hardware \u00b7 Generated on ' + new Date().toLocaleString('en-IN') + '</div>';

    const printWindow = window.open('', '_blank', 'width=900,height=750');
    if (!printWindow) return;

    printWindow.document.write(
      '<!DOCTYPE html><html><head><meta charset="utf-8"/>' +
      '<title>' + (isExpense ? 'Expense - ' : 'Invoice - ') + billNumber + '</title>' +
      '<style>' +
      '* { box-sizing:border-box;margin:0;padding:0; }' +
      '@page { size: A4 portrait; margin: 0; }' +
      'html, body { font-family:Arial,Helvetica,sans-serif;color:#111;background:#fff;padding:12mm 15mm;font-size:12px;margin:0;height:auto !important;min-height:0 !important;-webkit-print-color-adjust: exact; print-color-adjust: exact; }' +
      '.header { display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #e5e7eb;padding-bottom:20px;margin-bottom:24px; }' +
      '.brand-wrapper { display:flex;align-items:center;gap:12px; }' +
      '.brand-logo { height:48px;width:48px;object-fit:contain;border-radius:8px;background:#fff;border:1px solid #e5e7eb;padding:2px; }' +
      '.brand-info h1 { font-size:20px;font-weight:900;letter-spacing:-0.5px;color:#111;line-height:1; }' +
      '.brand-info p { font-size:10px;font-weight:700;letter-spacing:1px;color:#4f46e5;text-transform:uppercase;margin-top:4px; }' +
      '.meta-right { text-align:right; }' +
      '.dept-badge { display:inline-block;padding:3px 8px;background:#e0e7ff;color:#3730a3;font-weight:700;font-size:10px;border-radius:4px;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:6px; }' +
      '.bill-no { font-size:14px;font-weight:800;color:#111; }' +
      '.bill-date { font-size:11px;color:#666;margin-top:2px; }' +
      '.client-box { display:flex;justify-content:space-between;background:#f9fafb;border:1px solid #f3f4f6;border-radius:8px;padding:14px;margin-bottom:24px; }' +
      '.client-label { font-size:10px;font-weight:700;color:#9ca3af;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:4px; }' +
      '.client-name { font-size:14px;font-weight:800;color:#111; }' +
      '.client-addr { font-size:11px;color:#4b5563;margin-top:2px; }' +
      '.client-meta { text-align:right;font-size:11px;color:#4b5563; }' +
      '.client-meta p { margin-top:3px; }' +
      'table { width:100%;border-collapse:collapse;margin-bottom:24px; }' +
      'th { background:#f9fafb;padding:10px 14px;font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:0.5px;color:#6b7280;border-bottom:1px solid #e5e7eb;text-align:left; }' +
      'th.right { text-align:right; }' +
      'td { border-bottom:1px solid #f3f4f6;font-size:12px; }' +
      '.totals { display:flex;justify-content:flex-end;margin-top:16px; }' +
      '.totals-box { width:260px; }' +
      '.totals-row { display:flex;justify-content:space-between;padding:6px 0;font-size:12px;color:#4b5563; }' +
      '.totals-row.grand { border-top:2px solid #111;padding-top:10px;margin-top:4px;font-size:15px;font-weight:900;color:#111; }' +
      '.totals-row.grand .grand-amount { font-size:16px; }' +
      '.payment-section { margin-top:30px;border-top:2px dashed #cbd5e1;padding-top:16px;page-break-inside:avoid; }' +
      '.payment-card { border:1px solid #cbd5e1;border-radius:8px;padding:12px;background:#f8fafc;display:flex;gap:14px;align-items:center; }' +
      '.footer { margin-top:24px;padding-top:12px;border-top:1px solid #e5e7eb;text-align:center;font-size:10px;color:#9ca3af;font-weight:600; }' +
      '</style></head><body>' +
      '<div class="header">' + headerBrandHtml + headerMetaHtml + '<\/div>' +
      '<div class="client-box"><div><div class="client-label">Billed To:<\/div><div class="client-name">' + client.name + '<\/div><div class="client-addr">' + client.address + '<\/div><div class="client-addr">' + client.state + ' - ' + client.pincode + '<\/div><\/div>' +
      '<div class="client-meta"><p><strong>Mobile:<\/strong> ' + client.mobileNumber + '<\/p><p><strong>Max Due Cycle:<\/strong> ' + client.maxDueDays + ' Days<\/p><p style="color:#dc2626;font-weight:700;"><strong>Days Elapsed:<\/strong> ' + daysElapsed + ' Days<\/p><\/div><\/div>' +
      '<table><thead><tr><th>Product Name' + (isExpense ? '' : ' / HSN Code') + '<\/th>' + (isExpense ? '' : '<th class="right">GST %<\/th>') + '<th class="right">Quantity<\/th><th class="right">Amount<\/th><th class="right">Raw Total<\/th><th class="right">Discount<\/th><th class="right">Discounted Total<\/th><th class="right">Extra Charges<\/th><th class="right">Row Total<\/th><\/tr><\/thead>' +
      '<tbody>' + itemRows + '<\/tbody><\/table>' +
      '<div class="totals"><div class="totals-box">' +
      '<div class="totals-row"><span>Subtotal:<\/span><span>\u20b9' + formatAmount(subtotal) + '<\/span><\/div>' +
      '<div class="totals-row"><span>Total Extra Charges:<\/span><span>\u20b9' + formatAmount(totalExtra) + '<\/span><\/div>' +
      '<div class="totals-row"><span>Grand Total:<\/span><span>\u20b9' + formatAmount(grandTotal) + '<\/span><\/div>' +
      '<div class="totals-row"><span>Received Amount:<\/span><span style="color:#059669;font-weight:700;">\u20b9' + formatAmount(totalReceived) + '<\/span><\/div>' +
      '<div class="totals-row grand"><span>Remaining Due:<\/span><span class="grand-amount" style="color:#dc2626;">\u20b9' + formatAmount(totalDue) + '<\/span><\/div>' +
      '<\/div><\/div>' +
      '<div class="payment-section">' +
      '<div style="font-weight:800;font-size:11px;text-transform:uppercase;letter-spacing:0.5px;color:#1e293b;margin-bottom:8px;">Payment / Bank Transfer Details (' + department + ' Department)</div>' +
      '<div class="payment-card">' +
      '<div style="width:110px;height:110px;flex-shrink:0;border:1px solid #e2e8f0;border-radius:8px;background:#fff;display:flex;align-items:center;justify-content:center;overflow:hidden;padding:4px;">' +
      '<img src="' + window.location.origin + deptBankDetails.qrPath + '" style="width:100%;height:100%;object-fit:contain;" alt="QR Code" onerror="this.onerror=null;this.src=\'' + window.location.origin + '/qr-gst.svg\';" />' +
      '</div>' +
      '<div style="flex:1;font-size:11px;line-height:1.5;color:#1e293b;">' +
      '<div><strong>Bank Name:</strong> ' + deptBankDetails.bankName + '</div>' +
      '<div><strong>A/C Number:</strong> <span style="font-family:monospace;font-weight:800;font-size:12px;color:#0f172a;">' + deptBankDetails.accountNumber + '</span></div>' +
      '<div><strong>IFSC Code:</strong> <span style="font-family:monospace;font-weight:700;">' + deptBankDetails.ifscCode + '</span></div>' +
      '<div><strong>A/C Name:</strong> ' + deptBankDetails.accountName + '</div>' +
      '<div><strong>UPI ID:</strong> <span style="font-family:monospace;font-weight:700;color:#2563eb;">' + deptBankDetails.upiId + '</span></div>' +
      '</div>' +
      '</div>' +
      '</div>' +
      footerHtml +
      '<script>window.onload=function(){window.print();};<\/script>' +
      '<\/body><\/html>'
    );
    printWindow.document.close();
  };

  const handleExportExcel = () => {
    exportInvoiceModalExcel(
      billNumber,
      client,
      sales,
      subtotal,
      totalExtra,
      grandTotal,
      totalReceived,
      totalDue,
      department,
      `Invoice_${billNumber}_${client.name.replace(/\s+/g, '_')}.xlsx`
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl border border-zinc-200 shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="p-6 border-b border-zinc-200 bg-zinc-50 flex justify-between items-center">
          <div className="flex items-center space-x-3">
            {!isExpense && (
              <img src="/logo-icon.png" alt="Hetal Trading Co. Logo" className="h-10 w-10 rounded-xl border border-zinc-200 bg-white p-0.5 object-contain shadow-xs flex-shrink-0" />
            )}
            <div>
              <div className="flex items-center space-x-2">
                {!isExpense && (
                  <span className="px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-full bg-indigo-100 text-indigo-700">
                    {department} Company
                  </span>
                )}
                <h2 className="text-xl font-bold text-zinc-900">
                  {isExpense ? `Expense • Bill #${billNumber}` : `Invoice #${billNumber}`}
                </h2>
              </div>
              <p className="text-xs text-zinc-500 mt-1">
                {isExpense ? `Generated on ${billDate}` : `Hetal Trading Co. • Generated on ${billDate}`}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-zinc-400 hover:text-zinc-600 rounded-xl hover:bg-zinc-200/50 transition-colors">
            <FiX className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          <div className="bg-zinc-50 p-4 rounded-xl border border-zinc-200/80 flex flex-wrap justify-between gap-4">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Customer Details</div>
              <div className="text-base font-bold text-zinc-900 mt-0.5">{client.name}</div>
              <div className="text-xs text-zinc-600">{client.address}, {client.state} - {client.pincode}</div>
            </div>
            <div className="text-right text-xs text-zinc-600 space-y-1">
              <div><strong className="text-zinc-800">Mobile:</strong> {client.mobileNumber}</div>
              <div><strong className="text-zinc-800">Max Due Cycle:</strong> {client.maxDueDays} Days</div>
              <div className="text-rose-600 font-bold">
                <strong>Days Elapsed:</strong> {daysElapsed} Days
              </div>
            </div>
          </div>

          <div className="overflow-x-auto border border-zinc-200 rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-50 text-zinc-500 font-bold uppercase tracking-wider text-[10px] border-b border-zinc-200">
                <tr>
                  <th className="px-3 py-2.5">Product Name</th>
                  <th className="px-3 py-2.5 text-right">GST %</th>
                  <th className="px-3 py-2.5 text-right">Qty</th>
                  <th className="px-3 py-2.5 text-right">Amount</th>
                  <th className="px-3 py-2.5 text-right">Raw Total</th>
                  <th className="px-3 py-2.5 text-right">Discount</th>
                  <th className="px-3 py-2.5 text-right">Discounted Total</th>
                  <th className="px-3 py-2.5 text-right">Extra</th>
                  <th className="px-3 py-2.5 text-right">Row Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 bg-white">
                {sales.map((item) => {
                  const isItemBulk = item.billNumber.startsWith('BULK') || (item.product?.name || '').toLowerCase().includes('bulk');
                  const sellingPrice = Math.round(item.product.sellingPrice || item.product.purchasePrice || 0);
                  const gstRate = item.product.productFrom === 'Expense' ? 0 : (item.product.gstRate ?? 18);
                  const baseAmount = Math.round(sellingPrice * item.quantity);
                  const rawTotal = Math.round(baseAmount + baseAmount * (gstRate / 100));
                  const discount = Math.max(0, Math.round(rawTotal - item.amount));
                  const rowTotal = Math.round(item.amount + item.extraCharges);
                  return (
                    <tr key={item.id} className="hover:bg-zinc-50">
                      <td className="px-3 py-2 font-medium text-zinc-900">
                        {isItemBulk ? 'Bulk Monthly Sale' : item.product.name}
                        {!isItemBulk && <div className="text-[10px] text-zinc-400 font-mono">HSN: {item.product.hsnCode}</div>}
                      </td>
                      <td className="px-3 py-2 text-right text-zinc-400 font-mono text-xs">{isItemBulk ? '-' : `${gstRate}%`}</td>
                      <td className="px-3 py-2 text-right font-bold text-zinc-800 font-mono text-xs">{isItemBulk ? '-' : `${item.quantity} ${item.product.unit}s`}</td>
                      <td className="px-3 py-2 text-right text-zinc-400 font-mono text-xs">{isItemBulk ? '-' : formatCurrency(baseAmount)}</td>
                      <td className="px-3 py-2 text-right text-zinc-400 font-mono text-xs">{isItemBulk ? '-' : formatCurrency(rawTotal)}</td>
                      <td className="px-3 py-2 text-right text-zinc-400 font-mono text-xs">{isItemBulk ? '-' : formatCurrency(discount)}</td>
                      <td className="px-3 py-2 text-right font-bold text-zinc-900 font-mono text-xs">{formatCurrency(item.amount)}</td>
                      <td className="px-3 py-2 text-right text-zinc-400 font-mono text-xs">{isItemBulk ? '-' : formatCurrency(item.extraCharges)}</td>
                      <td className="px-3 py-2 text-right font-extrabold text-zinc-900 font-mono text-xs">{formatCurrency(rowTotal)}</td>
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
                <span className="font-medium text-zinc-900">{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>Total Extra Charges:</span>
                <span className="font-medium text-zinc-900">{formatCurrency(totalExtra)}</span>
              </div>
              <div className="flex justify-between">
                <span>Grand Total:</span>
                <span className="font-bold text-zinc-900">{formatCurrency(grandTotal)}</span>
              </div>
              <div className="flex justify-between text-emerald-600 font-semibold">
                <span>Received Amount:</span>
                <span>{formatCurrency(totalReceived)}</span>
              </div>
              <div className="flex justify-between border-t border-zinc-200 pt-2.5 text-base font-extrabold text-zinc-950">
                <span>Remaining Due:</span>
                <span className="text-rose-650">{formatCurrency(totalDue)}</span>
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
