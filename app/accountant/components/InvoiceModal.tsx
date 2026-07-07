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
    sku: string;
    purchasePrice: number;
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
  const billDate = new Date(firstSale.date).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const department = firstSale.product.productFrom;

  // Totals calculations
  const subtotal = sales.reduce((acc, item) => acc + (item.quantity * item.product.purchasePrice), 0);
  const totalExtra = sales.reduce((acc, item) => acc + item.extraCharges, 0);
  const grandTotal = subtotal + totalExtra;

  // Print/Save PDF handler
  const handlePrint = () => {
    window.print();
  };

  // Export Excel handler using xlsx (SheetJS)
  const handleExportExcel = () => {
    // 1. Prepare Invoice Header & Metadata
    const content = [
      ['RAKSHA & PATEL ENTERPRISE'],
      [`Department: ₹{department} billing board`],
      [`Invoice Number: ₹{billNumber}`],
      [`Invoice Date: ₹{billDate}`],
      [''],
      ['CLIENT DETAILS'],
      [`Client Name: ₹{client.name}`],
      [`Mobile Number: ₹{client.mobileNumber}`],
      [`Billing Address: ₹{client.address}, ₹{client.state} - ₹{client.pincode}`],
      [`Maximum Due Days: ₹{client.maxDueDays} days`],
      [''],
      ['Product Name', 'SKU', 'Quantity', 'Unit', 'Rate / Price', 'Extra Charges', 'Row Total']
    ];

    // 2. Add Itemized Sale Rows
    sales.forEach((item) => {
      const itemTotal = (item.quantity * item.product.purchasePrice) + item.extraCharges;
      content.push([
        item.product.name,
        item.product.sku,
        item.quantity.toString(),
        item.product.unit,
        `₹${item.product.purchasePrice.toFixed(2)}`,
        `₹${item.extraCharges.toFixed(2)}`,
        `₹${itemTotal.toFixed(2)}`
      ]);
    });

    // 3. Add Summary Totals
    content.push(
      [''],
      ['', '', '', '', '', 'Subtotal:', `₹${subtotal.toFixed(2)}`],
      ['', '', '', '', '', 'Total Extra:', `₹${totalExtra.toFixed(2)}`],
      ['', '', '', '', '', 'Grand Total:', `₹${grandTotal.toFixed(2)}`]
    );

    // 4. Generate Book and Sheet
    const worksheet = XLSX.utils.aoa_to_sheet(content);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Invoice Sheet');

    // 5. Trigger download
    XLSX.writeFile(workbook, `invoice_${billNumber}.xlsx`);
  };

  return (
    <div className="fixed inset-0 bg-zinc-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4 modal-overlay-bg">
      <div className="bg-white rounded-2xl border border-zinc-200 shadow-2xl w-full max-w-3xl overflow-hidden flex flex-col max-h-[90vh] animate-in fade-in zoom-in-95 duration-150 print-invoice-card">
        
        {/* Modal Header (Hidden in Print) */}
        <div className="p-6 border-b border-zinc-200 bg-zinc-50 flex justify-between items-center no-print">
          <div className="flex items-center space-x-2">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500"></span>
            <h4 className="text-base font-bold text-zinc-950">Invoice Generated Successfully</h4>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-md text-zinc-400 hover:text-zinc-600 hover:bg-zinc-100 transition-colors"
          >
            <FiX className="h-5 w-5" />
          </button>
        </div>

        {/* Invoice Body (Printed) */}
        <div className="flex-1 overflow-y-auto p-8 space-y-8 bg-white text-zinc-900 leading-relaxed">
          
          {/* Brand header */}
          <div className="flex justify-between items-start border-b border-zinc-200 pb-6">
            <div>
              <h2 className="text-2xl font-extrabold text-zinc-950 tracking-tight flex items-center">
                <span className="text-blue-600 mr-2">♦</span> Raksha & Patel
              </h2>
              <p className="text-xs text-zinc-500 mt-1">Enterprise Business Hub</p>
            </div>
            <div className="text-right">
              <span className="text-xs font-bold uppercase tracking-wider bg-zinc-100 px-2.5 py-1 rounded text-zinc-600">
                {department} Department
              </span>
              <p className="text-sm font-semibold text-zinc-900 mt-2">Bill No: {billNumber}</p>
              <p className="text-xs text-zinc-500">Date: {billDate}</p>
            </div>
          </div>

          {/* Client Details Section */}
          <div className="bg-zinc-50/50 p-6 rounded-xl border border-zinc-200/60 grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-2xs font-extrabold uppercase tracking-wider text-zinc-400 block mb-1">
                Billed To:
              </span>
              <p className="font-bold text-zinc-950 text-base">{client.name}</p>
              <p className="text-zinc-600 mt-1">{client.address}</p>
              <p className="text-zinc-600">{client.state} - {client.pincode}</p>
            </div>
            <div className="md:text-right flex flex-col justify-end space-y-1">
              <p className="text-zinc-600">
                <span className="font-semibold text-zinc-900">Mobile:</span> {client.mobileNumber}
              </p>
              <p className="text-zinc-600">
                <span className="font-semibold text-zinc-900">Max Due Cycle:</span> {client.maxDueDays} Days
              </p>
            </div>
          </div>

          {/* Itemized Sales Table */}
          <div className="border border-zinc-200 rounded-xl overflow-hidden">
            <table className="min-w-full divide-y divide-zinc-200 text-left text-sm">
              <thead className="bg-zinc-50 text-zinc-500 font-medium uppercase tracking-wider text-2xs">
                <tr>
                  <th className="px-6 py-3.5">Product Name / SKU</th>
                  <th className="px-6 py-3.5 text-right">Quantity</th>
                  <th className="px-6 py-3.5 text-right">Unit Price</th>
                  <th className="px-6 py-3.5 text-right">Extra Charges</th>
                  <th className="px-6 py-3.5 text-right">Row Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-150 bg-white text-zinc-800">
                {sales.map((item) => {
                  const rowTotal = (item.quantity * item.product.purchasePrice) + item.extraCharges;
                  return (
                    <tr key={item.id}>
                      <td className="px-6 py-4">
                        <div className="flex flex-col">
                          <span className="font-bold text-zinc-950">{item.product.name}</span>
                          <span className="text-xs text-zinc-400">SKU: {item.product.sku}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right font-medium">
                        {item.quantity} {item.product.unit}s
                      </td>
                      <td className="px-6 py-4 text-right text-zinc-500">
                        ₹{item.product.purchasePrice.toFixed(2)}
                      </td>
                      <td className="px-6 py-4 text-right text-zinc-500">
                        ₹{item.extraCharges.toFixed(2)}
                      </td>
                      <td className="px-6 py-4 text-right font-bold text-zinc-900">
                        ₹{rowTotal.toFixed(2)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Final Receipt Summary */}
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
              <div className="flex justify-between border-t border-zinc-200 pt-2.5 text-base font-extrabold text-zinc-950">
                <span>Grand Total:</span>
                <span className="text-emerald-600">₹{grandTotal.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Actions (Hidden in Print) */}
        <div className="p-6 border-t border-zinc-200 bg-zinc-50 flex flex-wrap justify-between items-center gap-3 no-print">
          <button
            onClick={onClose}
            className="px-4 py-2 border border-zinc-300 hover:bg-zinc-100 text-zinc-700 text-sm font-semibold rounded-lg transition-colors"
          >
            Cancel
          </button>
          
          <div className="flex space-x-3">
            <button
              onClick={handleExportExcel}
              className="flex items-center px-4 py-2 text-sm font-semibold text-zinc-700 bg-white border border-zinc-300 hover:bg-zinc-100 rounded-lg shadow-sm transition-colors"
            >
              <FiFileText className="mr-2 h-4 w-4" />
              Export Excel
            </button>
            <button
              onClick={handlePrint}
              className="flex items-center px-4 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm transition-colors"
            >
              <FiPrinter className="mr-2 h-4 w-4" />
              Print / Save PDF
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
