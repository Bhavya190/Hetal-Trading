import React, { useRef } from 'react';
import { FiX, FiPrinter } from 'react-icons/fi';

interface LedgerReportModalProps {
  client: any;
  sales: any[];
  ledgers: any[];
  totalInvoiced: number;
  totalReceived: number;
  totalDuePayment: number;
  department?: string;
  onClose: () => void;
}

const LedgerReportModal: React.FC<LedgerReportModalProps> = ({
  client,
  sales,
  ledgers,
  totalInvoiced,
  totalReceived,
  totalDuePayment,
  department,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 print:p-0 print:bg-white print:block overflow-y-auto">
      <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl print:shadow-none print:w-full print:max-w-none print:max-h-none print:h-auto print:rounded-none">
        
        {/* Modal Header (Hidden on Print) */}
        <div className="flex items-center justify-between p-4 border-b border-zinc-100 print:hidden shrink-0">
          <h2 className="text-lg font-black text-zinc-800">Print Ledger Report</h2>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => {
                const originalTitle = document.title;
                document.title = `Statement_${client.name.replace(/\\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}`;
                window.print();
                setTimeout(() => {
                  document.title = originalTitle;
                }, 100);
              }}
              className="flex items-center px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow cursor-pointer transition-colors"
            >
              <FiPrinter className="mr-2 h-4 w-4" /> Print / Save PDF
            </button>
            <button
              onClick={onClose}
              className="p-2 hover:bg-zinc-100 rounded-full transition-colors cursor-pointer text-zinc-500 hover:text-zinc-800"
            >
              <FiX className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Printable Content */}
        <div className="p-8 print:p-0 overflow-y-auto print:overflow-visible">
          <div className="max-w-4xl mx-auto space-y-6">
            
            {/* Report Header */}
            <div className="border-b-2 border-zinc-200 pb-4 mb-6 flex justify-between items-end">
              <div>
                <img src="/LOGO-1.jpeg" alt="PHD curtain sofa Fabrics" className="h-12 w-auto mb-2" />
                <h1 className="text-2xl font-black text-zinc-900 uppercase tracking-wide">
                  {department ? `${department} ` : ''}Client Ledger Report
                </h1>
                <p className="text-sm text-zinc-500 mt-1">Generated on: {new Date().toLocaleString()}</p>
              </div>
              <div className="text-right text-xs text-zinc-500">
                <strong>PHD curtain sofa Fabrics</strong><br />
                Business Hub
              </div>
            </div>

            {/* Account Summary */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
              <div className="p-4 bg-zinc-50 rounded-xl border border-zinc-200 print:border-zinc-300">
                <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block">Client Name</span>
                <span className="text-sm font-bold text-zinc-900">{client.name}</span>
              </div>
              <div className="p-4 bg-zinc-50 rounded-xl border border-zinc-200 print:border-zinc-300">
                <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block">Mobile</span>
                <span className="text-sm font-bold text-zinc-900">{client.mobileNumber}</span>
              </div>
              <div className="p-4 bg-zinc-50 rounded-xl border border-zinc-200 print:border-zinc-300">
                <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block">Total Invoiced (Debits)</span>
                <span className="text-sm font-bold text-zinc-900">₹{totalInvoiced.toFixed(2)}</span>
              </div>
              <div className="p-4 bg-zinc-50 rounded-xl border border-zinc-200 print:border-zinc-300">
                <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block">Total Received (Credits)</span>
                <span className="text-sm font-bold text-zinc-900">₹{totalReceived.toFixed(2)}</span>
              </div>
              <div className="p-4 bg-zinc-50 rounded-xl border border-zinc-200 print:border-zinc-300 md:col-span-4 bg-indigo-50 border-indigo-100 flex justify-between items-center">
                <span className="text-xs text-indigo-800 font-bold uppercase tracking-wider">Total Due Payment</span>
                <span className="text-2xl font-black text-rose-600">₹{totalDuePayment.toFixed(2)}</span>
              </div>
            </div>

            {/* Debits Section */}
            <div className="mb-8">
              <h3 className="text-base font-black text-zinc-800 uppercase tracking-wide mb-3 border-b border-zinc-200 pb-2">Debits (Invoices)</h3>
              {sales.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="min-w-full text-left text-xs whitespace-nowrap">
                    <thead className="bg-zinc-50 text-zinc-500 font-semibold uppercase tracking-wider">
                      <tr>
                        <th className="px-3 py-2 border-b border-zinc-200">Date</th>
                        <th className="px-3 py-2 border-b border-zinc-200">Bill No</th>
                        <th className="px-3 py-2 border-b border-zinc-200">Product</th>
                        <th className="px-3 py-2 border-b border-zinc-200 text-right">Qty (m)</th>
                        <th className="px-3 py-2 border-b border-zinc-200 text-right">Debit (₹)</th>
                        <th className="px-3 py-2 border-b border-zinc-200 text-right">Received (₹)</th>
                        <th className="px-3 py-2 border-b border-zinc-200 text-right">Outst. (₹)</th>
                        <th className="px-3 py-2 border-b border-zinc-200">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {sales.map((s, i) => {
                        const effectiveReceived = s.isPaid ? (s.amount + s.extraCharges) : (s.receivedAmount || 0);
                        const totalDebit = s.amount + s.extraCharges;
                        const outstanding = Math.max(0, totalDebit - effectiveReceived);
                        return (
                          <tr key={i} className="text-zinc-800">
                            <td className="px-3 py-2">{new Date(s.date).toLocaleDateString()}</td>
                            <td className="px-3 py-2 font-medium">{s.billNumber}</td>
                            <td className="px-3 py-2">{s.product?.name}</td>
                            <td className="px-3 py-2 text-right">{s.quantity}</td>
                            <td className="px-3 py-2 text-right font-medium">{totalDebit.toFixed(2)}</td>
                            <td className="px-3 py-2 text-right">{effectiveReceived.toFixed(2)}</td>
                            <td className="px-3 py-2 text-right font-medium text-rose-600">{outstanding > 0 ? outstanding.toFixed(2) : '-'}</td>
                            <td className="px-3 py-2 font-bold">{s.isPaid ? 'PAID' : 'DUE'}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-sm text-zinc-500 italic">No invoices found for this client.</p>
              )}
            </div>

            {/* Credits Section */}
            <div className="mb-4">
              <h3 className="text-base font-black text-zinc-800 uppercase tracking-wide mb-3 border-b border-zinc-200 pb-2">Credits (Payments Received)</h3>
              {(() => {
                const filteredLedgers = department ? ledgers.filter((l: any) => l.department === department) : ledgers;
                return filteredLedgers.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="min-w-full text-left text-xs whitespace-nowrap">
                    <thead className="bg-zinc-50 text-zinc-500 font-semibold uppercase tracking-wider">
                      <tr>
                        <th className="px-3 py-2 border-b border-zinc-200">Date</th>
                        <th className="px-3 py-2 border-b border-zinc-200 text-right">Amount (₹)</th>
                        <th className="px-3 py-2 border-b border-zinc-200">Summary Notes</th>
                        <th className="px-3 py-2 border-b border-zinc-200">Recorded By</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {filteredLedgers.map((l: any, i: number) => (
                        <tr key={i} className="text-zinc-800">
                          <td className="px-3 py-2">{new Date(l.date).toLocaleString()}</td>
                          <td className="px-3 py-2 text-right font-medium text-emerald-600">{l.amount.toFixed(2)}</td>
                          <td className="px-3 py-2 whitespace-normal break-words max-w-xs">{l.summary || '-'}</td>
                          <td className="px-3 py-2">{l.user?.name || l.operator?.name || 'Unknown'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                ) : (
                  <p className="text-sm text-zinc-500 italic">No payments recorded for this client.</p>
                );
              })()}
            </div>

          </div>
        </div>
      </div>
      
      {/* Global Print Styles embedded for overriding any layout issues */}
      <style dangerouslySetInnerHTML={{__html: `
        @media print {
          @page { margin: 0; size: auto; }
          body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          body * {
            visibility: hidden;
          }
          .print\\:block, .print\\:block * {
            visibility: visible;
          }
          .print\\:hidden, .print\\:hidden * {
            display: none !important;
          }
          .print\\:block {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            margin: 0;
            padding: 20mm;
          }
        }
      `}} />
    </div>
  );
};

export default LedgerReportModal;
