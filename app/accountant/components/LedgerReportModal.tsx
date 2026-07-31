import React from 'react';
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
  const handlePrint = () => {
    const printWindow = window.open('', '_blank', 'width=950,height=800');
    if (!printWindow) return;

    const debitsRows = sales.length > 0 ? sales.map((s) => {
      const effectiveReceived = Math.round(s.isPaid ? (s.amount + s.extraCharges) : (s.receivedAmount || 0));
      const totalDebit = Math.round(s.amount + s.extraCharges);
      const outstanding = Math.max(0, Math.round(totalDebit - effectiveReceived));
      const totalDays = Math.max(0, Math.floor((new Date().getTime() - new Date(s.date).getTime()) / (1000 * 60 * 60 * 24)));
      const limitDays = client?.maxDueDays || s.client?.maxDueDays || 30;
      const daysElapsed = s.isPaid ? 0 : Math.max(0, totalDays - limitDays);
      const isOverdue = !s.isPaid && daysElapsed > 0;

      return (
        '<tr>' +
        '<td>' + new Date(s.date).toLocaleDateString('en-IN') + '</td>' +
        '<td style="font-weight:700;font-family:monospace;">' + s.billNumber + '</td>' +
        '<td>' + (s.product?.name || '-') + '</td>' +
        '<td style="text-align:right;font-family:monospace;">' + s.quantity + '</td>' +
        '<td style="text-align:right;font-weight:600;font-family:monospace;">\u20b9' + Math.round(totalDebit) + '</td>' +
        '<td style="text-align:right;font-family:monospace;">\u20b9' + Math.round(effectiveReceived) + '</td>' +
        '<td style="text-align:right;font-weight:700;font-family:monospace;color:#dc2626;">' + (outstanding > 0 ? ('\u20b9' + Math.round(outstanding)) : '-') + '</td>' +
        '<td style="text-align:center;font-weight:700;font-family:monospace;color:' + (isOverdue ? '#dc2626' : '#666') + ';">' + (isOverdue ? (daysElapsed + ' day(s)') : '-') + '</td>' +
        '<td style="text-align:center;font-weight:800;">' + (s.isPaid ? 'PAID' : 'DUE') + '</td>' +
        '</tr>'
      );
    }).join('') : '<tr><td colSpan="9" style="text-align:center;color:#888;font-style:italic;">No invoices found</td></tr>';

    const filteredLedgers = department ? ledgers.filter((l: any) => l.department === department) : ledgers;
    const creditsRows = filteredLedgers.length > 0 ? filteredLedgers.map((l) => (
      '<tr>' +
      '<td>' + new Date(l.date).toLocaleString('en-IN') + '</td>' +
      '<td style="text-align:right;font-weight:700;font-family:monospace;color:#059669;">\u20b9' + Math.round(l.amount) + '</td>' +
      '<td>' + (l.summary || '-') + '</td>' +
      '<td>' + (l.user?.name || l.operator?.name || 'Unknown') + '</td>' +
      '</tr>'
    )).join('') : '<tr><td colSpan="4" style="text-align:center;color:#888;font-style:italic;">No payments recorded</td></tr>';

    const docTitle = `Statement_${client.name.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}`;

    printWindow.document.write(
      '<!DOCTYPE html><html><head><meta charset="utf-8"/>' +
      '<title>' + docTitle + '</title>' +
      '<style>' +
      '* { box-sizing:border-box;margin:0;padding:0; }' +
      '@page { size: A4 portrait; margin: 0; }' +
      'html, body { font-family:Arial,Helvetica,sans-serif;color:#111;background:#fff;padding:12mm 14mm;font-size:11px;margin:0;height:auto !important;min-height:0 !important;-webkit-print-color-adjust: exact; print-color-adjust: exact; }' +
      '.header { display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #e5e7eb;padding-bottom:12px;margin-bottom:16px; }' +
      '.brand-wrapper { display:flex;align-items:center;gap:12px; }' +
      '.brand-logo { height:44px;width:auto;object-fit:cover;border-radius:8px; }' +
      '.brand-title { font-size:20px;font-weight:900;text-transform:uppercase;color:#111;line-height:1.1; }' +
      '.meta-date { font-size:11px;color:#666;margin-top:2px; }' +
      '.company-info { text-align:right;font-size:11px;color:#555; }' +
      '.summary-grid { display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:16px; }' +
      '.summary-box { background:#f9fafb;border:1px solid #e5e7eb;border-radius:8px;padding:10px 12px; }' +
      '.summary-label { font-size:9px;font-weight:800;text-transform:uppercase;color:#888;display:block;margin-bottom:2px;letter-spacing:0.5px; }' +
      '.summary-val { font-size:13px;font-weight:800;color:#111; }' +
      '.due-box { grid-column:span 4;background:#eef2ff;border:1px solid #c7d2fe;border-radius:8px;padding:12px 16px;display:flex;justify-content:space-between;align-items:center; }' +
      '.due-label { font-size:11px;font-weight:800;text-transform:uppercase;color:#3730a3;letter-spacing:0.5px; }' +
      '.due-val { font-size:20px;font-weight:900;color:#dc2626;font-family:monospace; }' +
      '.section-title { font-size:12px;font-weight:900;text-transform:uppercase;letter-spacing:0.5px;margin-top:16px;margin-bottom:8px;border-bottom:1px solid #e5e7eb;padding-bottom:4px;color:#111; }' +
      'table { width:100%;border-collapse:collapse;table-layout:fixed;margin-bottom:16px;font-size:10px; }' +
      'thead th { background:#f4f4f5;padding:6px 8px;font-size:9px;font-weight:700;text-transform:uppercase;color:#555;text-align:left;border-bottom:1px solid #e5e7eb; }' +
      'tbody td { padding:6px 8px;border-bottom:1px solid #f4f4f5;color:#222; }' +
      '</style></head><body>' +
      '<div class="header"><div class="brand-wrapper"><img src="' + window.location.origin + '/LOGO-1.jpeg" class="brand-logo" alt="Patel Home Decore Logo" /><div><div class="brand-title">' + (department ? (department + ' ') : '') + 'Customer Ledger Report</div><div class="meta-date">Generated on: ' + new Date().toLocaleString('en-IN') + '</div></div></div>' +
      '<div class="company-info"><strong>Patel Home Decore</strong><br/>Curtain Sofa Fabrics</div></div>' +
      '<div class="summary-grid">' +
      '<div class="summary-box"><span class="summary-label">Customer Name</span><span class="summary-val">' + client.name + '</span></div>' +
      '<div class="summary-box"><span class="summary-label">Mobile</span><span class="summary-val">' + client.mobileNumber + '</span></div>' +
      '<div class="summary-box"><span class="summary-label">Total Invoiced (Debits)</span><span class="summary-val">\u20b9' + Math.round(totalInvoiced) + '</span></div>' +
      '<div class="summary-box"><span class="summary-label">Total Received (Credits)</span><span class="summary-val">\u20b9' + Math.round(totalReceived) + '</span></div>' +
      '<div class="due-box"><span class="due-label">Total Due Payment</span><span class="due-val">\u20b9' + Math.round(totalDuePayment) + '</span></div>' +
      '</div>' +
      '<div class="section-title">Debits (Invoices)</div>' +
      '<table><thead><tr><th style="width:11%;">Date</th><th style="width:9%;">Bill No</th><th style="width:24%;">Product</th><th style="width:7%;text-align:right;">Qty (m)</th><th style="width:11%;text-align:right;">Debit (₹)</th><th style="width:11%;text-align:right;">Received (₹)</th><th style="width:11%;text-align:right;">Outst. (₹)</th><th style="width:10%;text-align:center;">Days Elapsed</th><th style="width:6%;text-align:center;">Status</th></tr></thead>' +
      '<tbody>' + debitsRows + '</tbody></table>' +
      '<div class="section-title">Credits (Payments Received)</div>' +
      '<table><thead><tr><th style="width:20%;">Date</th><th style="width:15%;text-align:right;">Amount (₹)</th><th style="width:45%;">Summary Notes</th><th style="width:20%;">Recorded By</th></tr></thead>' +
      '<tbody>' + creditsRows + '</tbody></table>' +
      '<script>window.onload=function(){window.print();};<\/script>' +
      '</body></html>'
    );
    printWindow.document.close();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl border border-zinc-200 shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="p-6 border-b border-zinc-200 bg-zinc-50 flex justify-between items-center">
          <div>
            <h2 className="text-xl font-bold text-zinc-900">
              {department ? `${department} Company ` : ''}Ledger Report &bull; {client.name}
            </h2>
            <p className="text-xs text-zinc-500 mt-1">Mobile: {client.mobileNumber} &bull; Address: {client.address}</p>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={handlePrint}
              className="flex items-center space-x-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer"
            >
              <FiPrinter className="h-4 w-4" />
              <span>Print Report</span>
            </button>
            <button onClick={onClose} className="p-1.5 text-zinc-400 hover:text-zinc-600 rounded-xl hover:bg-zinc-200/50 transition-colors">
              <FiX className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-zinc-50 p-4 rounded-xl border border-zinc-200/80">
              <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider block">Total Invoiced (Debits)</span>
              <span className="text-lg font-extrabold text-zinc-900 font-mono mt-0.5 block">₹{Math.round(totalInvoiced)}</span>
            </div>
            <div className="bg-zinc-50 p-4 rounded-xl border border-zinc-200/80">
              <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider block">Total Received (Credits)</span>
              <span className="text-lg font-extrabold text-emerald-600 font-mono mt-0.5 block">₹{Math.round(totalReceived)}</span>
            </div>
            <div className="bg-rose-50/50 p-4 rounded-xl border border-rose-100">
              <span className="text-[10px] text-rose-500 font-bold uppercase tracking-wider block">Total Due Payment</span>
              <span className="text-lg font-extrabold text-rose-700 font-mono mt-0.5 block">₹{Math.round(totalDuePayment)}</span>
            </div>
          </div>

          {/* Debits Section */}
          <div>
            <h3 className="text-base font-black text-zinc-800 uppercase tracking-wide mb-3 border-b border-zinc-200 pb-2">Debits (Invoices Issued)</h3>
            {sales.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[11px] table-fixed border-collapse">
                  <thead className="bg-zinc-50 text-zinc-500 font-semibold uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="px-1.5 py-2 border-b border-zinc-200 w-[11%]">Date</th>
                      <th className="px-1.5 py-2 border-b border-zinc-200 w-[9%]">Bill No</th>
                      <th className="px-1.5 py-2 border-b border-zinc-200 w-[24%]">Product</th>
                      <th className="px-1.5 py-2 border-b border-zinc-200 text-right w-[7%]">Qty (m)</th>
                      <th className="px-1.5 py-2 border-b border-zinc-200 text-right w-[11%]">Debit (₹)</th>
                      <th className="px-1.5 py-2 border-b border-zinc-200 text-right w-[11%]">Received (₹)</th>
                      <th className="px-1.5 py-2 border-b border-zinc-200 text-right w-[11%]">Outst. (₹)</th>
                      <th className="px-1.5 py-2 border-b border-zinc-200 text-center w-[10%]">Days Elapsed</th>
                      <th className="px-1.5 py-2 border-b border-zinc-200 text-center w-[6%]">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {sales.map((s: any, i: number) => {
                      const effectiveReceived = Math.round(s.isPaid ? (s.amount + s.extraCharges) : (s.receivedAmount || 0));
                      const totalDebit = Math.round(s.amount + s.extraCharges);
                      const outstanding = Math.max(0, Math.round(totalDebit - effectiveReceived));
                      const totalDays = Math.max(0, Math.floor((new Date().getTime() - new Date(s.date).getTime()) / (1000 * 60 * 60 * 24)));
                      const limitDays = client?.maxDueDays || s.client?.maxDueDays || 30;
                      const daysElapsed = s.isPaid ? 0 : Math.max(0, totalDays - limitDays);
                      const isOverdue = !s.isPaid && daysElapsed > 0;
                      const isBulk = s.billNumber.startsWith('BULK') || (s.product?.name || '').toLowerCase().includes('bulk');

                      return (
                        <tr key={i} className="text-zinc-800">
                          <td className="px-1.5 py-1.5">{new Date(s.date).toLocaleDateString('en-IN')}</td>
                          <td className="px-1.5 py-1.5 font-medium font-mono">{isBulk ? '-' : s.billNumber}</td>
                          <td className="px-1.5 py-1.5 truncate" title={isBulk ? 'Bulk Monthly Sale' : s.product?.name}>
                            {isBulk ? 'Bulk Monthly Sale' : s.product?.name}
                          </td>
                          <td className="px-1.5 py-1.5 text-right font-mono">{isBulk ? '-' : s.quantity}</td>
                          <td className="px-1.5 py-1.5 text-right font-medium font-mono">₹{Math.round(totalDebit)}</td>
                          <td className="px-1.5 py-1.5 text-right font-mono">₹{Math.round(effectiveReceived)}</td>
                          <td className="px-1.5 py-1.5 text-right font-medium font-mono text-rose-600">{outstanding > 0 ? `₹${Math.round(outstanding)}` : '-'}</td>
                          <td className={`px-1.5 py-1.5 text-center font-bold font-mono ${isOverdue ? 'text-rose-600' : 'text-zinc-500'}`}>
                            {isOverdue ? `${daysElapsed} day(s)` : '-'}
                          </td>
                          <td className="px-1.5 py-1.5 text-center font-bold">{s.isPaid ? 'PAID' : 'DUE'}</td>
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
                  <table className="w-full text-left text-[11px] table-fixed border-collapse">
                  <thead className="bg-zinc-50 text-zinc-500 font-semibold uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="px-1.5 py-2 border-b border-zinc-200 w-[20%]">Date</th>
                      <th className="px-1.5 py-2 border-b border-zinc-200 text-right w-[15%]">Amount (₹)</th>
                      <th className="px-1.5 py-2 border-b border-zinc-200 w-[45%]">Summary Notes</th>
                      <th className="px-1.5 py-2 border-b border-zinc-200 w-[20%]">Recorded By</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {filteredLedgers.map((l: any, i: number) => (
                      <tr key={i} className="text-zinc-800">
                        <td className="px-1.5 py-1.5">{new Date(l.date).toLocaleString('en-IN')}</td>
                        <td className="px-1.5 py-1.5 text-right font-medium font-mono text-emerald-600">₹{Math.round(l.amount)}</td>
                        <td className="px-1.5 py-1.5 whitespace-normal break-words">{l.summary || '-'}</td>
                        <td className="px-1.5 py-1.5">{l.user?.name || l.operator?.name || 'Unknown'}</td>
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
  );
};

export default LedgerReportModal;
