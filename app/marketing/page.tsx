'use client';

import React, { useState, Suspense, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import DashboardShell from '@/components/DashboardShell';
import LedgerReportModal from '@/app/accountant/components/LedgerReportModal';
import { usePathname } from 'next/navigation';
import * as XLSX from 'xlsx';
import { formatCurrency, formatAmount } from '@/lib/formatters';
import { exportProductsToExcel } from '@/lib/excelExport';
import { getTodayDateString, toYYYYMMDD, formatDate, formatDateShort } from '@/lib/dateUtils';
import { 
  FiPlus, 
  FiLoader, 
  FiSend, 
  FiCheckCircle, 
  FiUsers, 
  FiMapPin, 
  FiPhone,
  FiSearch,
  FiDollarSign,
  FiCalendar,
  FiActivity,
  FiClock,
  FiFileText,
  FiDownload,
  FiPrinter,
  FiShare2,
  FiX,
  FiUser,
  FiBox,
  FiLayers,
  FiEdit,
  FiTrash2
} from 'react-icons/fi';

interface ClientData {
  id: number;
  name: string;
  mobileNumber: string;
  address: string;
  state: string;
  pincode: string;
  maxDueDays: number;
}

interface Product {
  id: number;
  name: string;
  serialNumber: string;
  purchasePrice: number;
  sellingPrice?: number;
  gstRate?: number;
  unit: string;
  productFrom: 'RE' | 'PHD';
  inventory: number;
}

function MarketingDashboard() {
  const queryClient = useQueryClient();
  const pathname = usePathname();
  const activeTab = useMemo(() => {
    const parts = pathname.split('/').filter(Boolean);
    return parts[1] || 'dashboard';
  }, [pathname]);

  // Client modal form
  const [isClientModalOpen, setIsClientModalOpen] = useState(false);
  const [clientForm, setClientForm] = useState({
    name: '',
    mobileNumber: '',
    address: '',
    state: '',
    pincode: '',
    maxDueDays: 30,
  });
  const [clientError, setClientError] = useState('');
  const [clientSuccess, setClientSuccess] = useState('');

  // Payment recording modal
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [paymentForm, setPaymentForm] = useState({
    amount: '',
    paymentType: 'Cash' as 'Cash' | 'Bank Transfer' | 'UPI',
    department: 'RE' as 'RE' | 'PHD',
    date: getTodayDateString(),
    summary: '',
    targetBillNumber: '',
  });
  const [paymentError, setPaymentError] = useState('');
  const [paymentSuccess, setPaymentSuccess] = useState('');

  // Bulk Monthly Entry State & Mutation
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [bulkForm, setBulkForm] = useState({
    clientId: '',
    month: new Date().toISOString().slice(0, 7),
    totalAmount: '',
    receivedAmount: '',
    department: 'RE' as 'RE' | 'PHD',
  });
  const [bulkClientSearch, setBulkClientSearch] = useState('');
  const [isBulkClientDropdownOpen, setIsBulkClientDropdownOpen] = useState(false);
  const [bulkFormError, setBulkFormError] = useState('');

  const bulkEntryMutation = useMutation({
    mutationFn: async (data: typeof bulkForm) => {
      const res = await axios.post('/api/sales/bulk', data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales-history'] });
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      queryClient.invalidateQueries({ queryKey: ['client-ledgers'] });
      queryClient.invalidateQueries({ queryKey: ['ledgers'] });
      setIsBulkModalOpen(false);
      setBulkForm({
        clientId: '',
        month: new Date().toISOString().slice(0, 7),
        totalAmount: '',
        receivedAmount: '',
        department: 'RE',
      });
      setBulkClientSearch('');
      setBulkFormError('');
    },
    onError: (err: any) => {
      setBulkFormError(err.response?.data?.error || 'Failed to record bulk entry');
    },
  });

  const handleBulkSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setBulkFormError('');
    if (!bulkForm.clientId || !bulkForm.month || !bulkForm.totalAmount || !bulkForm.department) {
      setBulkFormError('Please complete all required fields.');
      return;
    }
    if (Number(bulkForm.totalAmount) <= 0) {
      setBulkFormError('Total monthly amount must be greater than 0.');
      return;
    }
    bulkEntryMutation.mutate(bulkForm);
  };

  // Edit Payment Log state
  const [editingPayment, setEditingPayment] = useState<any | null>(null);
  const [editPaymentForm, setEditPaymentForm] = useState({
    id: 0,
    amount: '',
    date: '',
    summary: '',
    department: 'RE' as 'RE' | 'PHD',
  });
  const [isSubmittingEditPayment, setIsSubmittingEditPayment] = useState(false);

  const handleSaveEditPayment = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!editPaymentForm.id || !editPaymentForm.amount || Number(editPaymentForm.amount) <= 0) {
      alert("Please enter a valid positive payment amount.");
      return;
    }
    setIsSubmittingEditPayment(true);
    try {
      await axios.put('/api/ledgers', {
        id: editPaymentForm.id,
        amount: Number(editPaymentForm.amount),
        date: editPaymentForm.date,
        summary: editPaymentForm.summary,
        department: editPaymentForm.department,
      });
      queryClient.invalidateQueries({ queryKey: ['client-ledgers'] });
      queryClient.invalidateQueries({ queryKey: ['sales-history'] });
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      queryClient.invalidateQueries({ queryKey: ['ledgers'] });
      setEditingPayment(null);
    } catch (err: any) {
      console.error("Failed to edit payment log", err);
      alert(err.response?.data?.error || err.message || "Failed to update payment log.");
    } finally {
      setIsSubmittingEditPayment(false);
    }
  };

  const handleDeletePaymentLog = async (item: any) => {
    if (!window.confirm(`Are you sure you want to delete payment log #PAY-${item.id} of ₹${item.amount}? All related bill balances will be recalculated automatically.`)) {
      return;
    }
    try {
      await axios.delete(`/api/ledgers?id=${item.id}`);
      queryClient.invalidateQueries({ queryKey: ['client-ledgers'] });
      queryClient.invalidateQueries({ queryKey: ['sales-history'] });
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      queryClient.invalidateQueries({ queryKey: ['ledgers'] });
    } catch (err: any) {
      console.error("Failed to delete payment log", err);
      alert(err.response?.data?.error || err.message || "Failed to delete payment log.");
    }
  };

  // Bills list states
  const [selectedClientForBills, setSelectedClientForBills] = useState<ClientData | null>(null);
  const [checkedInvoices, setCheckedInvoices] = useState<Record<string, boolean>>({});
  const [billSearchQuery, setBillSearchQuery] = useState('');
  const [billStatusFilter, setBillStatusFilter] = useState('ALL'); // ALL, PAID, DUE
  const [ledgerDeptTab, setLedgerDeptTab] = useState<'ALL' | 'RE' | 'PHD'>('ALL');
  const [isLedgerReportModalOpen, setIsLedgerReportModalOpen] = useState(false);

  // Client search query state
  const [clientSearchQuery, setClientSearchQuery] = useState('');

  // Inventory search & filter state
  const [inventorySearchQuery, setInventorySearchQuery] = useState('');
  const [inventoryDeptFilter, setInventoryDeptFilter] = useState<'ALL' | 'RE' | 'PHD'>('ALL');

  // Fetch Clients list
  const { data: clients = [], isLoading: clientsLoading } = useQuery<ClientData[]>({
    queryKey: ['clients'],
    queryFn: async () => {
      const res = await axios.get('/api/clients');
      return res.data;
    },
    staleTime: 1000 * 60 * 5,
    refetchOnWindowFocus: false,
  });

  // Fetch Sales list
  const { data: salesHistoryList = [], isLoading: salesLoading } = useQuery<any[]>({
    queryKey: ['sales-history'],
    queryFn: async () => {
      const res = await axios.get('/api/sales');
      return res.data;
    },
    staleTime: 1000 * 60 * 5,
    refetchOnWindowFocus: false,
  });

  // Fetch client specific ledgers
  const { data: clientLedgers = [], isLoading: ledgersLoading } = useQuery<any[]>({
    queryKey: ['client-ledgers', selectedClientForBills?.id],
    queryFn: async () => {
      if (!selectedClientForBills) return [];
      const res = await axios.get(`/api/ledgers?clientId=${selectedClientForBills.id}`);
      return res.data;
    },
    enabled: !!selectedClientForBills,
    staleTime: 1000 * 60 * 5,
    refetchOnWindowFocus: false,
  });

  // Fetch Products list
  const { data: products = [], isLoading: productsLoading } = useQuery<Product[]>({
    queryKey: ['products'],
    queryFn: async () => {
      const res = await axios.get('/api/products');
      return res.data;
    },
    staleTime: 1000 * 60 * 5,
    refetchOnWindowFocus: false,
  });

  // Create Client Mutation
  const createClientMutation = useMutation({
    mutationFn: async (data: typeof clientForm) => {
      const res = await axios.post('/api/clients', data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      setClientForm({
        name: '',
        mobileNumber: '',
        address: '',
        state: '',
        pincode: '',
        maxDueDays: 30,
      });
      setClientError('');
      setClientSuccess('Customer profile created successfully!');
      setTimeout(() => {
        setClientSuccess('');
        setIsClientModalOpen(false);
      }, 2000);
    },
    onError: (err: any) => {
      setClientError(err.response?.data?.error || 'Failed to create client');
    },
  });

  // Toggle single payment status
  const togglePaymentMutation = useMutation({
    mutationFn: async ({ saleId, isPaid }: { saleId: number; isPaid: boolean }) => {
      const res = await axios.put('/api/sales', { saleId, isPaid });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales-history'] });
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      queryClient.invalidateQueries({ queryKey: ['client-ledgers'] });
      queryClient.invalidateQueries({ queryKey: ['ledgers'] });
    },
  });

  // Record payment received mutation
  const recordPaymentMutation = useMutation({
    mutationFn: async (data: { clientId: number; amount: number; date: string; summary: string; department: string; targetBillNumber?: string }) => {
      const res = await axios.post('/api/clients/payment', data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales-history'] });
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      queryClient.invalidateQueries({ queryKey: ['client-ledgers'] });
      queryClient.invalidateQueries({ queryKey: ['ledgers'] });
      setPaymentSuccess('Payment recorded and allocated successfully!');
      setPaymentForm({
        amount: '',
        paymentType: 'Cash',
        department: ledgerDeptTab !== 'ALL' ? (ledgerDeptTab as 'RE' | 'PHD') : 'RE',
        date: getTodayDateString(),
        summary: '',
        targetBillNumber: '',
      });
      setPaymentError('');
      setTimeout(() => {
        setPaymentSuccess('');
        setIsPaymentModalOpen(false);
      }, 2000);
    },
    onError: (err: any) => {
      setPaymentError(err.response?.data?.error || 'Failed to record payment');
    },
  });

  // Handler for creating client
  const handleClientSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientForm.name || !clientForm.mobileNumber || !clientForm.address || !clientForm.state || !clientForm.pincode) {
      setClientError('All address and name fields are required');
      return;
    }
    createClientMutation.mutate(clientForm);
  };

  // Handler for submitting received payment
  const handlePaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClientForBills) return;
    const amountVal = Number(paymentForm.amount);
    if (isNaN(amountVal) || amountVal <= 0) {
      setPaymentError('Enter a valid amount greater than ₹0');
      return;
    }
    const finalSummary = paymentForm.summary.trim()
      ? `[${paymentForm.paymentType}] ${paymentForm.summary.trim()}`
      : `[${paymentForm.paymentType}]`;

    recordPaymentMutation.mutate({
      clientId: selectedClientForBills.id,
      amount: Math.round(amountVal),
      date: paymentForm.date,
      department: paymentForm.department,
      summary: finalSummary,
      targetBillNumber: paymentForm.targetBillNumber,
    });
  };

  // Bulk Payment status toggler
  const [isBulkProcessing, setIsBulkProcessing] = useState(false);
  const handleBulkTogglePayment = async (isPaid: boolean) => {
    if (!selectedClientForBills) return;
    const selectedIds = Object.keys(checkedInvoices).filter((id) => checkedInvoices[id]).map(Number);
    if (selectedIds.length === 0) return;

    setIsBulkProcessing(true);
    try {
      await axios.put('/api/sales', { saleIds: selectedIds, isPaid });
      queryClient.invalidateQueries({ queryKey: ['sales-history'] });
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      queryClient.invalidateQueries({ queryKey: ['client-ledgers'] });
      queryClient.invalidateQueries({ queryKey: ['ledgers'] });
      setCheckedInvoices({});
    } catch (err: any) {
      console.error("Bulk payment status toggle failed", err);
      alert(err.response?.data?.error || err.message || "Failed to update payment status for some items.");
    } finally {
      setIsBulkProcessing(false);
    }
  };

  // WhatsApp Share helper for single invoice
  const shareWhatsApp = (sale: any) => {
    const totalDays = Math.max(0, Math.floor((new Date().getTime() - new Date(sale.date).getTime()) / (1000 * 60 * 60 * 24)));
    const limitDays = sale.client?.maxDueDays || selectedClientForBills?.maxDueDays || 30;
    const days = sale.isPaid ? 0 : Math.max(0, totalDays - limitDays);
    const statusText = sale.isPaid ? '✅ PAID' : `❌ OUTSTANDING DUE (${days} days overdue)`;
    const text = 
      `*Hetal Trading Co. Invoice*\n` +
      `--------------------------------\n` +
      `*Bill Number:* ${sale.billNumber}\n` +
      `*Date:* ${formatDate(sale.date)}\n` +
      `*Client:* ${sale.client.name}\n` +
      `*Mobile:* ${sale.client.mobileNumber}\n` +
      `*Product:* ${sale.product.name} (${sale.product.productFrom})\n` +
      `*Quantity:* ${sale.quantity} ${sale.product.unit}(s)\n` +
      `*Subtotal:* ₹${Math.round(sale.amount)}\n` +
      `*Extra Charges:* ₹${Math.round(sale.extraCharges)}\n` +
      `*Grand Total:* ₹${Math.round(sale.amount + sale.extraCharges)}\n` +
      `*Payment Status:* ${statusText}\n` +
      `--------------------------------\n` +
      `Thank you for doing business with us!`;
    window.open(`https://wa.me/91${sale.client.mobileNumber}?text=${encodeURIComponent(text)}`, '_blank');
  };

  // WhatsApp Share statement for multiple selected invoices
  const shareWhatsAppLedger = () => {
    if (!selectedClientForBills) return;
    const selectedSales = clientInvoices;
    if (selectedSales.length === 0) return;

    let statementText = '';
    let totalDues = 0;
    
    selectedSales.forEach((s) => {
      const totalDays = Math.max(0, Math.floor((new Date().getTime() - new Date(s.date).getTime()) / (1000 * 60 * 60 * 24)));
      const limitDays = selectedClientForBills?.maxDueDays || s.client?.maxDueDays || 30;
      const days = s.isPaid ? 0 : Math.max(0, totalDays - limitDays);
      const invoiceTotal = s.amount + s.extraCharges;
      totalDues += s.isPaid ? 0 : invoiceTotal;
      const statusSymbol = s.isPaid ? '✅ PAID' : `❌ DUE (${days} days elapsed)`;
      statementText += 
        `• *Bill #${s.billNumber}* (${formatDate(s.date)}):\n` +
        `  Product: ${s.product.name}\n` +
        `  Qty: ${s.quantity} ${s.product.unit}\n` +
        `  Total: ₹${Math.round(invoiceTotal)} (${statusSymbol})\n\n`;
    });

    const deptPrefix = ledgerDeptTab !== 'ALL' ? `${ledgerDeptTab} ` : '';
    const text = 
      `*Hetal Trading Co. ${deptPrefix}Portal Invoice Statement*\n` +
      `-------------------------------------------\n` +
      `*Client:* ${selectedClientForBills.name}\n` +
      `*Mobile:* ${selectedClientForBills.mobileNumber}\n` +
      `*Statement Outstanding Dues:* ₹${Math.round(totalDues)}\n` +
      `-------------------------------------------\n\n` +
      statementText +
      `Please clear any outstanding payments. Thank you for doing business with us!`;

    window.open(`https://wa.me/91${selectedClientForBills.mobileNumber}?text=${encodeURIComponent(text)}`, '_blank');
  };

  // Excel Exporter for selected client invoices
  const exportLedgerReportToExcel = () => {
    if (!selectedClientForBills) return;
    const selectedSales = clientInvoices;
    if (selectedSales.length === 0) return;

    const exportData = selectedSales.map((s) => {
      const days = Math.max(0, Math.floor((new Date().getTime() - new Date(s.date).getTime()) / (1000 * 60 * 60 * 24)));
      return {
        'Bill Number': s.billNumber,
        'Date': formatDate(s.date),
        'Customer Name': selectedClientForBills.name,
        'Product': s.product.name,
        'Serial No.': s.product.serial_number || '',
        'Company': s.product.productFrom,
        'Quantity': s.quantity,
        'Unit': s.product.unit,
        'Amount (₹)': s.amount,
        'Extra Charges (₹)': s.extraCharges,
        'Total Invoice (₹)': s.amount + s.extraCharges,
        'Days Outstanding': days,
        'Allowed Term (Days)': selectedClientForBills.maxDueDays,
        'Payment Status': s.isPaid ? 'PAID' : 'DUE'
      };
    });

    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Statement');
    XLSX.writeFile(workbook, `Statement_${selectedClientForBills.name.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  // Filter client details invoices list
  const clientInvoices = salesHistoryList.filter((s) => {
    if (!selectedClientForBills) return false;
    if (s.clientId !== selectedClientForBills.id) return false;

    const matchesSearch = 
      s.billNumber.toLowerCase().includes(billSearchQuery.toLowerCase()) ||
      s.product.name.toLowerCase().includes(billSearchQuery.toLowerCase());

    const matchesStatus = 
      billStatusFilter === 'ALL' ||
      (billStatusFilter === 'PAID' && s.isPaid) ||
      (billStatusFilter === 'DUE' && !s.isPaid);

    const matchesDept = 
      ledgerDeptTab === 'ALL' || 
      s.product.productFrom === ledgerDeptTab;

    return matchesSearch && matchesStatus && matchesDept;
  });

  // Group client invoices bill-wise
  const groupedClientInvoices = useMemo(() => {
    const map = new Map<string, {
      billNumber: string;
      date: Date | string;
      client: any;
      clientId: number;
      items: any[];
      totalQuantity: number;
      totalBaseAmount: number;
      totalRawTotal: number;
      totalDiscount: number;
      totalDiscountedAmount: number;
      totalExtraCharges: number;
      totalPrice: number;
      receivedAmount: number;
      dueAmount: number;
      isPaid: boolean;
    }>();

    clientInvoices.forEach((s) => {
      const isBulk = s.billNumber?.startsWith('BULK') || (s.product?.name || '').toLowerCase().includes('bulk');
      let key = s.billNumber;
      if (!key || key.trim() === '' || isBulk) {
        key = `single_${s.id}`;
      }

      const sellingPrice = s.product?.sellingPrice || s.product?.purchasePrice || 0;
      const gstRate = s.product?.gstRate || 18;
      const baseAmount = sellingPrice * s.quantity;
      const rawTotal = baseAmount + baseAmount * (gstRate / 100);
      const discount = Math.max(0, rawTotal - s.amount);
      const totalPrice = s.amount + (s.extraCharges || 0);
      const received = s.receivedAmount || 0;

      if (!map.has(key)) {
        map.set(key, {
          billNumber: s.billNumber,
          date: s.date,
          client: s.client,
          clientId: s.clientId,
          items: [s],
          totalQuantity: s.quantity,
          totalBaseAmount: baseAmount,
          totalRawTotal: rawTotal,
          totalDiscount: discount,
          totalDiscountedAmount: s.amount,
          totalExtraCharges: s.extraCharges || 0,
          totalPrice: totalPrice,
          receivedAmount: received,
          dueAmount: Math.max(0, totalPrice - received),
          isPaid: s.isPaid,
        });
      } else {
        const existing = map.get(key)!;
        existing.items.push(s);
        existing.totalQuantity += s.quantity;
        existing.totalBaseAmount += baseAmount;
        existing.totalRawTotal += rawTotal;
        existing.totalDiscount += discount;
        existing.totalDiscountedAmount += s.amount;
        existing.totalExtraCharges += (s.extraCharges || 0);
        existing.totalPrice += totalPrice;
        existing.receivedAmount += received;
        existing.dueAmount = Math.max(0, existing.totalPrice - existing.receivedAmount);
        if (!s.isPaid) existing.isPaid = false;
      }
    });

    return Array.from(map.values());
  }, [clientInvoices]);

  // Account Summary calculations
  const clientSalesHistory = salesHistoryList.filter(
    (s: any) => selectedClientForBills && 
                (Number(s.clientId) === Number(selectedClientForBills.id) || Number(s.client?.id) === Number(selectedClientForBills.id)) &&
                (ledgerDeptTab === 'ALL' || s.product?.productFrom === ledgerDeptTab)
  );
  const creditLedgersFiltered = clientLedgers.filter(
    (l: any) => l.type === 'CREDIT' && (ledgerDeptTab === 'ALL' || l.department === ledgerDeptTab)
  );
  const totalInvoiced = clientSalesHistory.reduce((sum: number, s: any) => sum + (s.amount + s.extraCharges), 0);
  const totalReceivedFromLedgers = creditLedgersFiltered.reduce((sum: number, l: any) => sum + (l.amount || 0), 0);
  const totalReceivedFromSales = clientSalesHistory.reduce((sum: number, s: any) => sum + (s.isPaid ? (s.amount + s.extraCharges) : (s.receivedAmount || 0)), 0);
  const totalReceived = Math.max(totalReceivedFromLedgers, totalReceivedFromSales);
  const totalDuePayment = Math.max(0, totalInvoiced - totalReceived);

  const getTabTitle = () => {
    switch (activeTab) {
      case 'dashboard':
        return 'Dashboard';
      case 'bills':
        return 'Bills & Invoices Ledger';
      case 'clients':
        return 'Customers directory';
        return 'Customer Directory';
      default:
        return 'Marketing Portal';
    }
  };

  return (
    <DashboardShell title={getTabTitle()}>
      
      {/* 1. Dashboard Tab */}
      {activeTab === 'dashboard' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-sm flex items-center justify-between">
              <div>
                <span className="text-[10px] text-zinc-400 block font-bold uppercase tracking-wider">Total Outstanding Dues</span>
                <span className="text-2xl font-black text-zinc-900 mt-1 font-mono block">
                  ₹{salesHistoryList
                    .filter((s) => !s.isPaid)
                    .reduce((sum, s) => sum + (s.amount + s.extraCharges - (s.receivedAmount || 0)), 0)
                    .toFixed(2)}
                </span>
              </div>
              <div className="p-3 bg-rose-50 rounded-xl text-rose-600 border border-rose-100">
                <FiDollarSign className="h-6 w-6" />
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-sm flex items-center justify-between">
              <div>
                <span className="text-[10px] text-zinc-400 block font-bold uppercase tracking-wider">Pending Bills Ledger</span>
                <span className="text-2xl font-black text-zinc-900 mt-1 font-mono block">
                  {salesHistoryList.filter((s) => !s.isPaid).length}
                </span>
              </div>
              <div className="p-3 bg-amber-50 rounded-xl text-amber-600 border border-amber-100">
                <FiFileText className="h-6 w-6" />
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-sm flex items-center justify-between">
              <div>
                <span className="text-[10px] text-zinc-400 block font-bold uppercase tracking-wider">Active Customer Directory</span>
                <span className="text-2xl font-black text-zinc-900 mt-1 font-mono block">
                  {clients.length}
                </span>
              </div>
              <div className="p-3 bg-indigo-50 rounded-xl text-indigo-650 border border-indigo-100">
                <FiUsers className="h-6 w-6" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Top Outstanding Clients Progress Chart */}
            <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-sm space-y-6">
              <div>
                <h3 className="text-sm font-bold text-zinc-900 uppercase tracking-wider">Top Outstanding Customer Balances</h3>
                <p className="text-xs text-zinc-400 mt-1">Visualization of largest pending receivables from system clients.</p>
              </div>

              {clientsLoading ? (
                <div className="py-12 text-center text-zinc-400">
                  <FiLoader className="animate-spin h-6 w-6 mx-auto mb-2 text-indigo-500" />
                  <span className="text-xs font-semibold text-zinc-500">Loading metrics...</span>
                </div>
              ) : (
                <div className="space-y-4">
                  {(() => {
                    const clientDues = clients.map((c) => {
                      const due = salesHistoryList
                        .filter((s) => s.clientId === c.id && !s.isPaid)
                        .reduce((sum, s) => sum + (s.amount + s.extraCharges - (s.receivedAmount || 0)), 0);
                      return { name: c.name, due };
                    })
                    .filter((c) => c.due > 0)
                    .sort((a, b) => b.due - a.due)
                    .slice(0, 5);

                    if (clientDues.length === 0) {
                      return <div className="text-center py-6 text-zinc-500 text-xs font-semibold">No unpaid outstanding dues found!</div>;
                    }

                    const maxDue = clientDues[0]?.due || 1;

                    return clientDues.map((c) => {
                      const percentage = Math.min(100, (c.due / maxDue) * 100);
                      return (
                        <div key={c.name} className="space-y-2">
                          <div className="flex justify-between items-center text-xs font-bold">
                            <span className="text-zinc-800">{c.name}</span>
                            <span className="text-rose-600 font-mono">₹{Math.round(c.due)}</span>
                          </div>
                          <div className="w-full bg-zinc-100 h-2.5 rounded-full overflow-hidden">
                            <div 
                              className="bg-indigo-650 h-full rounded-full transition-all duration-500" 
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                        </div>
                      );
                    });
                  })()}
                </div>
              )}
            </div>

            {/* Oldest Pending Invoices */}
            <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-sm space-y-6">
              <div>
                <h3 className="text-sm font-bold text-zinc-900 uppercase tracking-wider">Oldest Pending Bills</h3>
                <p className="text-xs text-zinc-400 mt-1">High-priority unpaid invoices requiring immediate collection outreach.</p>
              </div>

              {salesLoading ? (
                <div className="py-12 text-center text-zinc-400">
                  <FiLoader className="animate-spin h-6 w-6 mx-auto mb-2 text-indigo-500" />
                  <span className="text-xs font-semibold text-zinc-500">Loading registry...</span>
                </div>
              ) : (
                <div className="space-y-3">
                  {(() => {
                    const oldestPending = salesHistoryList
                      .filter((s) => !s.isPaid)
                      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
                      .slice(0, 5);

                    if (oldestPending.length === 0) {
                      return <div className="text-center py-6 text-zinc-500 text-xs font-semibold">No pending invoices at the moment.</div>;
                    }

                    return oldestPending.map((sale) => {
                      const days = Math.max(0, Math.floor((new Date().getTime() - new Date(sale.date).getTime()) / (1000 * 60 * 60 * 24)));
                      return (
                        <div 
                          key={sale.id} 
                          className="flex justify-between items-center p-3 border border-zinc-150 rounded-xl hover:border-zinc-300 transition-colors"
                        >
                          <div>
                            <div className="text-xs font-bold text-zinc-800">Bill #{sale.billNumber} &bull; {sale.client.name}</div>
                            <span className="text-[10px] text-zinc-400 font-mono mt-0.5 block">
                              Date: {formatDate(sale.date)}
                            </span>
                          </div>
                          <div className="text-right">
                            <span className="text-xs font-bold text-rose-600 block font-mono">₹{Math.round(sale.amount + sale.extraCharges)}</span>
                            <span className="text-[9px] font-bold text-rose-500 uppercase tracking-wider flex items-center justify-end mt-0.5">
                              <FiClock className="mr-1" /> {days} days old
                            </span>
                          </div>
                        </div>
                      );
                    });
                  })()}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 2. Inventory Stock Tab */}
      {activeTab === 'inventory' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          {/* Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-sm flex flex-col justify-between">
              <div className="flex justify-between items-center">
                <span className="text-2xs font-bold uppercase tracking-wider text-zinc-500">Total Products</span>
                <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
                  <FiBox className="h-4.5 w-4.5" />
                </div>
              </div>
              <div className="mt-4">
                <span className="text-2xl font-black text-zinc-900 leading-none">{products.length}</span>
                <p className="text-[10px] text-zinc-400 mt-1 font-semibold">Catalog Specifications</p>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-sm flex flex-col justify-between">
              <div className="flex justify-between items-center">
                <span className="text-2xs font-bold uppercase tracking-wider text-zinc-500">RE Company Stock</span>
                <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
                  <FiLayers className="h-4.5 w-4.5" />
                </div>
              </div>
              <div className="mt-4">
                <span className="text-2xl font-black text-blue-600 leading-none font-mono">
                  {products.filter((p) => p.productFrom === 'RE').reduce((acc, p) => acc + (p.inventory || 0), 0)}
                </span>
                <p className="text-[10px] text-zinc-400 mt-1 font-semibold">Total RE Units Available</p>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-sm flex flex-col justify-between">
              <div className="flex justify-between items-center">
                <span className="text-2xs font-bold uppercase tracking-wider text-zinc-500">PHD Company Stock</span>
                <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
                  <FiLayers className="h-4.5 w-4.5" />
                </div>
              </div>
              <div className="mt-4">
                <span className="text-2xl font-black text-amber-600 leading-none font-mono">
                  {products.filter((p) => p.productFrom === 'PHD').reduce((acc, p) => acc + (p.inventory || 0), 0)}
                </span>
                <p className="text-[10px] text-zinc-400 mt-1 font-semibold">Total PHD Units Available</p>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-sm flex flex-col justify-between">
              <div className="flex justify-between items-center">
                <span className="text-2xs font-bold uppercase tracking-wider text-zinc-500">In-Stock Products</span>
                <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
                  <FiCheckCircle className="h-4.5 w-4.5" />
                </div>
              </div>
              <div className="mt-4">
                <span className="text-2xl font-black text-emerald-600 leading-none">
                  {products.filter((p) => p.inventory > 0).length}
                </span>
                <p className="text-[10px] text-emerald-500 font-bold mt-1 uppercase tracking-wider">Available for Order</p>
              </div>
            </div>
          </div>

          {/* Search & Filter Bar */}
          <div className="bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-sm flex flex-col sm:flex-row gap-4 items-center justify-between">
            <div className="relative w-full sm:w-80">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-zinc-400">
                <FiSearch className="h-4 w-4" />
              </span>
              <input
                type="text"
                placeholder="Search product spec or code..."
                value={inventorySearchQuery}
                onChange={(e) => setInventorySearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-zinc-200 rounded-xl text-xs bg-white text-zinc-800 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all placeholder-zinc-400"
              />
            </div>

            {/* Department Filter Tabs */}
            <div className="flex items-center space-x-1.5 bg-zinc-100 p-1 rounded-xl w-full sm:w-auto">
              {(['ALL', 'RE', 'PHD'] as const).map((dept) => (
                <button
                  key={dept}
                  onClick={() => setInventoryDeptFilter(dept)}
                  className={`flex-1 sm:flex-initial px-4 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                    inventoryDeptFilter === dept
                      ? 'bg-white text-zinc-900 shadow-xs'
                      : 'text-zinc-500 hover:text-zinc-800'
                  }`}
                >
                  {dept === 'ALL' ? 'All Departments' : dept}
                </button>
              ))}
            </div>
          </div>

          {/* Inventory Table */}
          <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-zinc-150 flex flex-wrap justify-between items-center gap-3 bg-zinc-50/20">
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
            </div>

            {productsLoading ? (
              <div className="p-12 text-center text-zinc-400">
                <FiLoader className="animate-spin h-6 w-6 mx-auto mb-2 text-indigo-500" />
                <span className="text-xs font-semibold text-zinc-500">Loading stock inventory...</span>
              </div>
            ) : (() => {
              const filteredProducts = products.filter((p) => {
                const matchesDept = inventoryDeptFilter === 'ALL' || p.productFrom === inventoryDeptFilter;
                const matchesSearch = p.name.toLowerCase().includes(inventorySearchQuery.toLowerCase()) || p.serialNumber.toLowerCase().includes(inventorySearchQuery.toLowerCase());
                return matchesDept && matchesSearch;
              }).sort((a, b) => {
                const nameComp = a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
                if (nameComp !== 0) return nameComp;
                return a.serialNumber.localeCompare(b.serialNumber, undefined, { numeric: true, sensitivity: 'base' });
              });

              if (filteredProducts.length === 0) {
                return (
                  <div className="p-12 text-center text-zinc-500 text-sm font-semibold">
                    No matching products found in stock inventory.
                  </div>
                );
              }

              return (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-zinc-100 text-left text-sm">
                    <thead className="bg-zinc-50/40 text-zinc-600 font-bold uppercase tracking-wider text-[10px] border-b border-zinc-100">
                      <tr>
                        <th className="px-4 py-3">Serial / SKU</th>
                        <th className="px-4 py-3">Product Specification</th>
                        <th className="px-4 py-3 text-center">Company</th>
                        <th className="px-4 py-3 text-right font-semibold">Price (₹)</th>
                        <th className="px-4 py-3 text-right font-semibold">Available Stock Quantity</th>
                        <th className="px-4 py-3 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100 bg-white text-zinc-700">
                      {filteredProducts.map((prod) => {
                        const price = prod.sellingPrice || prod.purchasePrice || 0;
                        const isInStock = prod.inventory > 0;
                        return (
                          <tr key={prod.id} className="hover:bg-zinc-50/20 transition-colors">
                            <td className="px-4 py-3 font-mono font-bold text-zinc-500 text-xs">
                              {prod.serialNumber}
                            </td>
                            <td className="px-4 py-3 font-bold text-zinc-900">
                              {prod.name}
                            </td>
                            <td className="px-4 py-3 text-center">
                              <span
                                className={`inline-flex px-2 py-0.5 rounded-md text-[10px] font-bold uppercase border ${
                                  prod.productFrom === 'RE'
                                    ? 'bg-blue-100 text-blue-800 border-blue-200'
                                    : 'bg-amber-100 text-amber-800 border-amber-200'
                                }`}
                              >
                                {prod.productFrom}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right font-semibold text-zinc-800 font-mono">
                              ₹{Math.round(price)} / {prod.unit}
                            </td>
                            <td className="px-4 py-3 text-right font-mono font-extrabold text-sm">
                              <span className={`px-2.5 py-1 rounded-xl border ${
                                isInStock
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-rose-50 text-rose-700 border-rose-200'
                              }`}>
                                {prod.inventory} {prod.unit}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <span className={`inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase border ${
                                isInStock
                                  ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                                  : 'bg-rose-100 text-rose-800 border-rose-200'
                              }`}>
                                <span className={`h-1.5 w-1.5 rounded-full ${isInStock ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                                <span>{isInStock ? 'IN STOCK' : 'OUT OF STOCK'}</span>
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* 3. Bills Tab */}
      {activeTab === 'bills' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          {selectedClientForBills === null ? (
            // ==========================================
            // MASTER SCREEN: CLIENT DUES SUMMARY LIST
            // ==========================================
            <>
              {/* Toolbar & Search */}
              <div className="bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-sm flex flex-col sm:flex-row gap-4 items-center justify-between">
                <div className="relative w-full sm:w-80">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-zinc-500">
                    <FiSearch className="h-4 w-4" />
                  </span>
                  <input
                    type="text"
                    placeholder="Search customer name..."
                    value={billSearchQuery}
                    onChange={(e) => setBillSearchQuery(e.target.value)}
                    className="pl-9 pr-4 py-2 border border-zinc-200 rounded-xl text-xs w-full focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-colors text-zinc-800 placeholder-zinc-500 font-medium bg-white"
                  />
                </div>
                
                {/* Stats summary badges */}
                <div className="flex space-x-6 text-xs text-zinc-500 font-medium">
                  <div>
                    <span>Total Outstanding Dues: </span>
                    <span className="font-bold text-rose-600 font-mono">
                      ₹{Math.round(
                        salesHistoryList
                          .filter((s) => !s.isPaid && (ledgerDeptTab === 'ALL' || s.product?.productFrom === ledgerDeptTab))
                          .reduce((sum, s) => sum + (s.amount + s.extraCharges - (s.receivedAmount || 0)), 0)
                      )}
                    </span>
                  </div>
                  <div>
                    <span>Pending Bills: </span>
                    <span className="font-bold text-zinc-800 font-mono">
                      {salesHistoryList.filter((s) => !s.isPaid && (ledgerDeptTab === 'ALL' || s.product?.productFrom === ledgerDeptTab)).length}
                    </span>
                  </div>
                </div>
              </div>

              {/* Client Summary Table */}
              <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-sm overflow-hidden">
                <div className="p-6 border-b border-zinc-150 flex justify-between items-center bg-zinc-50/20">
                  <div>
                    <h3 className="text-sm font-bold text-zinc-900 uppercase tracking-wider">Customer Accounts Dues</h3>
                    <p className="text-xs text-zinc-500 mt-1">Outstanding balances, invoice count, and credit terms status per customer.</p>
                  </div>
                </div>
                {clientsLoading || salesLoading ? (
                  <div className="p-12 text-center text-zinc-400">
                    <FiLoader className="animate-spin h-6 w-6 mx-auto mb-2 text-indigo-500" />
                    <span className="text-xs font-semibold text-zinc-500">Loading accounts summary...</span>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-zinc-100 text-left text-sm">
                      <thead className="bg-zinc-50/40 text-zinc-600 font-bold uppercase tracking-wider text-[10px] border-b border-zinc-100">
                        <tr>
                          <th className="px-3 py-2 text-left">Customer Name</th>
                          <th className="px-3 py-2 text-center">Outstanding Bills</th>
                          <th className="px-3 py-2 text-right">Total Due Payment</th>
                          <th className="px-3 py-2 text-center">Allowed Terms Limit</th>
                          <th className="px-3 py-2 text-center">Credit Status</th>
                          <th className="px-3 py-2 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-100 bg-white text-zinc-700">
                        {(() => {
                          const clientBillsSummary = (clients || []).map((client) => {
                            const clientSales = salesHistoryList.filter(
                              (s) =>
                                (Number(s.clientId) === Number(client.id) || Number(s.client?.id) === Number(client.id)) &&
                                (ledgerDeptTab === 'ALL' || s.product?.productFrom === ledgerDeptTab)
                            );
                            const dueSales = clientSales.filter(
                              (s) => !s.isPaid && Math.round((s.amount + s.extraCharges) - (s.receivedAmount || 0)) > 0
                            );
                            const totalDue = dueSales.reduce(
                              (acc, curr) => acc + Math.max(0, (curr.amount + curr.extraCharges) - (curr.receivedAmount || 0)),
                              0
                            );
                            const pendingCount = dueSales.length;

                            // Check if overdue
                            const hasOverdue = dueSales.some((s) => {
                              const totalDays = Math.max(0, Math.floor((new Date().getTime() - new Date(s.date).getTime()) / (1000 * 60 * 60 * 24)));
                              const limitDays = s.client?.maxDueDays || client.maxDueDays || 30;
                              return totalDays > limitDays;
                            });

                            return { client, pendingCount, totalDue, hasOverdue };
                          });

                          const filteredSummary = clientBillsSummary.filter((cs) =>
                            cs.client.name.toLowerCase().includes(billSearchQuery.toLowerCase())
                          );

                          const sortedSummary = [...filteredSummary].sort((a, b) => b.totalDue - a.totalDue);

                          if (sortedSummary.length === 0) {
                            return (
                              <tr>
                                <td colSpan={6} className="px-6 py-12 text-center text-zinc-500 font-semibold">
                                  No customer records match the search lookup.
                                </td>
                              </tr>
                            );
                          }

                          return sortedSummary.map(({ client, pendingCount, totalDue, hasOverdue }) => (
                            <tr key={client.id} className="hover:bg-zinc-50/10 transition-colors">
                              <td className="px-3 py-2 text-left">
                                <button
                                  onClick={() => {
                                    setSelectedClientForBills(client);
                                    setCheckedInvoices({});
                                    setBillSearchQuery('');
                                    setBillStatusFilter('ALL');
                                  }}
                                  className="text-sm font-bold text-zinc-900 hover:text-indigo-600 transition-colors cursor-pointer text-left focus:outline-none"
                                >
                                  {client.name}
                                </button>
                                <div className="text-[10px] text-zinc-400 font-mono mt-0.5">{client.mobileNumber}</div>
                              </td>
                              <td className="px-3 py-2 text-center font-mono text-xs">
                                <span className={`font-semibold ${pendingCount > 0 ? 'text-zinc-900 font-bold' : 'text-zinc-400'}`}>
                                  {pendingCount}
                                </span>
                              </td>
                              <td className="px-3 py-2 text-right font-bold font-mono text-xs text-zinc-900">
                                {formatCurrency(totalDue)}
                              </td>
                              <td className="px-3 py-2 text-center text-zinc-600 font-mono text-xs">
                                {client.maxDueDays}
                              </td>
                              <td className="px-3 py-2 text-center">
                                <span
                                  className={`inline-flex px-2 py-0.5 rounded-full text-[9px] font-bold uppercase border ${
                                    pendingCount === 0
                                      ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                                      : hasOverdue
                                      ? 'bg-rose-100 text-rose-800 border-rose-200'
                                      : 'bg-amber-100 text-amber-800 border-amber-200'
                                  }`}
                                >
                                  {pendingCount === 0 ? 'Clear' : hasOverdue ? 'Overdue' : 'Due'}
                                </span>
                              </td>
                              <td className="px-3 py-2 text-right">
                                <button
                                  onClick={() => {
                                    setSelectedClientForBills(client);
                                    setCheckedInvoices({});
                                    setBillSearchQuery('');
                                    setBillStatusFilter('ALL');
                                  }}
                                  className="text-xs font-bold text-indigo-600 hover:text-indigo-800 hover:underline transition-all cursor-pointer"
                                >
                                  View &rarr;
                                </button>
                              </td>
                            </tr>
                          ));
                        })()}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          ) : (
            // ==========================================
            // DETAIL SCREEN: CLIENT BILLS DETAILED LEDGER
            // ==========================================
            <>
              {/* Back Button Toolbar & Client Header card */}
              <div className="flex flex-col gap-4">
                
              {/* Account Summary Section */}
              <div className="bg-zinc-50 border border-zinc-200 rounded-2xl p-6 mt-6">
                <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-wider mb-4">Account Summary Statement</h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* Total Invoiced */}
                  <div className="bg-white p-4 rounded-xl border border-zinc-200 shadow-2xs">
                    <span className="text-[10px] text-zinc-400 block font-bold uppercase tracking-wider">Total Invoiced (Debits)</span>
                    <span className="text-xl font-extrabold text-zinc-800 font-mono">
                      {formatCurrency(totalInvoiced)}
                    </span>
                  </div>
                  
                  {/* Total Received */}
                  <div className="bg-white p-4 rounded-xl border border-zinc-200 shadow-2xs">
                    <span className="text-[10px] text-zinc-400 block font-bold uppercase tracking-wider">Total Received (Credits)</span>
                    <span className="text-xl font-extrabold text-emerald-600 font-mono">
                      {formatCurrency(totalReceived)}
                    </span>
                  </div>
                  
                  {/* Net Outstanding */}
                  <div className="bg-white p-4 rounded-xl border border-zinc-200 shadow-2xs">
                    <span className="text-[10px] text-zinc-400 block font-bold uppercase tracking-wider">Total Due Payment</span>
                    <span className="text-xl font-extrabold text-rose-600 font-mono">
                      {formatCurrency(totalDuePayment)}
                    </span>
                  </div>
                </div>
              </div>
              
                <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-zinc-200 pb-4 gap-3">
                  <div className="flex items-center space-x-3">
                    <button
                      onClick={() => {
                        setSelectedClientForBills(null);
                        setCheckedInvoices({});
                        setBillSearchQuery('');
                        setBillStatusFilter('ALL');
                        setLedgerDeptTab('ALL');
                      }}
                      className="px-3 py-1.5 border border-zinc-200 hover:bg-zinc-50 text-zinc-700 text-xs font-bold rounded-xl transition-colors cursor-pointer bg-white"
                    >
                      &larr; Back to Summary
                    </button>
                    <div>
                      <h2 className="text-base font-black text-zinc-900 uppercase tracking-wide">
                        {selectedClientForBills.name} Invoices
                      </h2>
                      <p className="text-[10px] text-zinc-500 mt-0.5">
                        Allowed term: {selectedClientForBills.maxDueDays} Days &bull; {selectedClientForBills.address}
                      </p>
                    </div>
                  </div>
                  
                  {/* Quick stats and Add Payment button */}
                  <div className="flex items-center space-x-3">
                    <button
                      onClick={() => {
                        if (selectedClientForBills) {
                          setBulkForm({
                            clientId: selectedClientForBills.id.toString(),
                            month: new Date().toISOString().slice(0, 7),
                            totalAmount: '',
                            receivedAmount: '',
                            department: ledgerDeptTab !== 'ALL' ? (ledgerDeptTab as 'RE' | 'PHD') : 'RE',
                          });
                          setBulkClientSearch(selectedClientForBills.name);
                        }
                        setBulkFormError('');
                        setIsBulkModalOpen(true);
                      }}
                      className="flex items-center px-4 py-2 text-xs font-semibold text-zinc-700 bg-zinc-100 hover:bg-zinc-200 border border-zinc-200/80 rounded-xl shadow-2xs transition-all cursor-pointer"
                    >
                      <FiPlus className="mr-1.5 h-4 w-4 text-indigo-600" /> Bulk Monthly Entry
                    </button>

                    <button
                      onClick={() => {
                        setPaymentForm({
                          amount: '',
                          paymentType: 'Cash',
                          department: ledgerDeptTab !== 'ALL' ? (ledgerDeptTab as 'RE' | 'PHD') : 'RE',
                          date: getTodayDateString(),
                          summary: '',
                          targetBillNumber: '',
                        });
                        setPaymentError('');
                        setPaymentSuccess('');
                        setIsPaymentModalOpen(true);
                      }}
                      className="flex items-center px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-sm hover:shadow transition-all cursor-pointer"
                    >
                      <FiPlus className="mr-1 h-3.5 w-3.5" /> Record Payment Received
                    </button>

                    <div className="text-right">
                      <span className="text-[10px] text-zinc-400 block font-bold uppercase tracking-wider">Customer Outstanding</span>
                      <span className="text-lg font-black text-rose-600 font-mono">
                        {formatCurrency(salesHistoryList
                          .filter((s) => selectedClientForBills && (Number(s.clientId) === Number(selectedClientForBills.id) || Number(s.client?.id) === Number(selectedClientForBills.id)) && !s.isPaid && (ledgerDeptTab === 'ALL' || s.product?.productFrom === ledgerDeptTab))
                          .reduce((sum, s) => sum + (s.amount + s.extraCharges - (s.receivedAmount || 0)), 0))}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Filter and Checkbox Bulk Toolbar */}
                <div className="bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-sm flex flex-col lg:flex-row gap-4 items-center justify-between">
                  {/* Left: filters */}
                  <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
                    
                    {/* Department Tabs */}
                    <div className="flex bg-zinc-100 p-1 rounded-xl items-center border border-zinc-200 shadow-inner">
                      {['ALL', 'RE', 'PHD'].map((tab) => (
                        <button
                          key={tab}
                          onClick={() => setLedgerDeptTab(tab as any)}
                          className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                            ledgerDeptTab === tab
                              ? 'bg-white text-zinc-900 shadow-sm border-b border-zinc-200'
                              : 'text-zinc-500 hover:text-zinc-700 hover:bg-zinc-200/50'
                          }`}
                        >
                          {tab === 'ALL' ? 'All Bills' : tab}
                        </button>
                      ))}
                    </div>

                    <div className="relative flex-1 md:flex-initial">
                      <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-zinc-400">
                        <FiSearch className="h-4 w-4" />
                      </span>
                      <input
                        type="text"
                        placeholder="Search Bill No or Product..."
                        value={billSearchQuery}
                        onChange={(e) => setBillSearchQuery(e.target.value)}
                        className="pl-9 pr-4 py-2 border border-zinc-200 rounded-xl text-xs w-full md:w-56 focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-colors text-zinc-800 placeholder-zinc-500 font-medium bg-white"
                      />
                    </div>

                    <select
                      value={billStatusFilter}
                      onChange={(e) => setBillStatusFilter(e.target.value)}
                      className="px-3 py-2 border border-zinc-200 rounded-xl text-xs bg-white text-zinc-800 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all cursor-pointer"
                    >
                      <option value="ALL">All Payments</option>
                      <option value="PAID">PAID only</option>
                      <option value="DUE">DUE only</option>
                    </select>
                  </div>

                  {/* Right: Checked Bulk action buttons */}
                  {(() => {
                    const checkedList = clientInvoices.filter((s) => checkedInvoices[s.id]);
                    const checkedCount = checkedList.length;

                    return (
                      <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto justify-end">
                        {checkedCount > 0 && (
                          <span className="text-2xs font-bold text-indigo-700 bg-indigo-50 border border-indigo-100 px-2 py-1 rounded-lg">
                            {checkedCount} Selected
                          </span>
                        )}
                        
                        <button
                          onClick={shareWhatsAppLedger}
                          className="flex items-center px-3 py-1.5 border border-zinc-200 hover:border-emerald-250 hover:bg-emerald-50/20 text-emerald-700 bg-white text-2xs font-bold rounded-xl transition-all shadow-2xs cursor-pointer"
                          title="Send statement of bills on WhatsApp"
                        >
                          <FiShare2 className="mr-1 h-3 w-3" /> WhatsApp Statement
                        </button>

                        <button
                          onClick={exportLedgerReportToExcel}
                          className="flex items-center px-3 py-1.5 border border-zinc-200 hover:border-emerald-250 hover:bg-emerald-50/20 text-emerald-700 bg-white text-2xs font-bold rounded-xl transition-all shadow-2xs cursor-pointer"
                        >
                          <FiDownload className="mr-1 h-3 w-3" /> Export Excel
                        </button>

                        <button
                          onClick={() => setIsLedgerReportModalOpen(true)}
                          className="flex items-center px-3 py-1.5 border border-zinc-200 hover:border-indigo-200 hover:bg-indigo-50/20 text-indigo-700 bg-white text-2xs font-bold rounded-xl transition-all shadow-2xs cursor-pointer"
                        >
                          <FiPrinter className="mr-1 h-3 w-3" /> Print Ledger / PDF
                        </button>

                        <button
                          onClick={() => handleBulkTogglePayment(true)}
                          disabled={checkedCount === 0 || isBulkProcessing}
                          className="px-3 py-1.5 border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 disabled:opacity-40 disabled:hover:bg-emerald-50 bg-white text-2xs font-bold rounded-xl transition-all shadow-2xs cursor-pointer"
                        >
                          Mark PAID
                        </button>

                        <button
                          onClick={() => handleBulkTogglePayment(false)}
                          disabled={checkedCount === 0 || isBulkProcessing}
                          className="px-3 py-1.5 border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-800 disabled:opacity-40 disabled:hover:bg-rose-50 bg-white text-2xs font-bold rounded-xl transition-all shadow-2xs cursor-pointer"
                        >
                          Mark DUE
                        </button>
                      </div>
                    );
                  })()}
                </div>
              </div>

              {/* Invoices List Table */}
              <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-sm overflow-hidden">
                <div className="p-5 border-b border-zinc-150 flex justify-between items-center bg-zinc-50/20">
                  <div>
                    <h3 className="text-sm font-bold text-zinc-900 uppercase tracking-wider">Invoices &amp; Debit Register</h3>
                    <p className="text-xs text-zinc-500 mt-1">Detailed list of customer invoices and debits added from the daily entry.</p>
                  </div>
                </div>
                {groupedClientInvoices.length === 0 ? (
                  <div className="p-12 text-center text-zinc-550 text-sm font-semibold">
                    No customer invoices match the filters.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-zinc-100 text-left text-sm">
                      <thead className="bg-zinc-50/40 text-zinc-600 font-bold uppercase tracking-wider text-[10px] border-b border-zinc-100">
                        <tr>
                          <th className="px-5 py-4 w-12 text-center">
                            <input
                              type="checkbox"
                              checked={clientInvoices.length > 0 && clientInvoices.every((s) => checkedInvoices[s.id])}
                              onChange={(e) => {
                                const checked = e.target.checked;
                                const updated = { ...checkedInvoices };
                                clientInvoices.forEach((s) => {
                                  updated[s.id] = checked;
                                });
                                setCheckedInvoices(updated);
                              }}
                              className="rounded border-zinc-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer h-3.5 w-3.5"
                            />
                          </th>
                          <th className="px-3 py-2">Bill No</th>
                          <th className="px-3 py-2">Date</th>
                          <th className="px-3 py-2">Product Specs</th>
                          <th className="px-3 py-2 text-right font-semibold">Quantity</th>
                          <th className="px-3 py-2 text-right font-semibold">Raw Total</th>
                          <th className="px-3 py-2 text-right font-semibold">Discount</th>
                          <th className="px-3 py-2 text-right font-semibold">Discounted Total</th>
                          <th className="px-3 py-2 text-right font-semibold">Extra Charges</th>
                          <th className="px-3 py-2 text-right font-semibold">Total Price</th>
                          <th className="px-3 py-2 text-right font-semibold">Received</th>
                          <th className="px-3 py-2 text-right font-semibold">Due</th>
                          <th className="px-3 py-2 text-center font-semibold">Days Elapsed</th>
                          <th className="px-3 py-2 text-center font-semibold">Credit Limit</th>
                          <th className="px-3 py-2 text-center font-semibold">Payment Status</th>
                          <th className="px-3 py-2 text-right font-semibold">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-100 bg-white text-zinc-700">
                        {groupedClientInvoices.map((group) => {
                          const isBulk = group.billNumber?.startsWith('BULK') || group.items.some((i: any) => (i.product?.name || '').toLowerCase().includes('bulk'));
                          const totalDays = Math.max(0, Math.floor((new Date().getTime() - new Date(group.date).getTime()) / (1000 * 60 * 60 * 24)));
                          const limitDays = selectedClientForBills?.maxDueDays || group.items[0]?.client?.maxDueDays || 30;
                          const daysElapsed = group.isPaid ? 0 : Math.max(0, totalDays - limitDays);
                          const isOverdue = !group.isPaid && daysElapsed > 0;
                          const isGroupChecked = group.items.length > 0 && group.items.every((s) => checkedInvoices[s.id]);

                          return (
                            <tr key={group.items[0]?.id ? `client_bill_${group.items[0].id}` : (group.billNumber || 'bill_group')} className="hover:bg-zinc-50/10 transition-colors">
                              <td className="px-5 py-4 text-center align-top">
                                <input
                                  type="checkbox"
                                  checked={isGroupChecked}
                                  onChange={(e) => {
                                    const checked = e.target.checked;
                                    const updated = { ...checkedInvoices };
                                    group.items.forEach((s) => {
                                      updated[s.id] = checked;
                                    });
                                    setCheckedInvoices(updated);
                                  }}
                                  className="rounded border-zinc-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer h-3.5 w-3.5"
                                />
                              </td>
                              <td className="px-3 py-2 font-mono font-bold text-zinc-900 text-xs align-top">
                                {isBulk ? <span className="text-zinc-400 font-normal">-</span> : `#${group.billNumber}`}
                              </td>
                              <td className="px-3 py-2 text-zinc-500 font-mono text-xs align-top whitespace-nowrap">
                                {formatDate(group.date)}
                              </td>
                              <td className="px-3 py-2 font-medium text-zinc-700 align-top">
                                {isBulk ? (
                                  'Bulk Monthly Sale'
                                ) : group.items.length === 1 ? (
                                  <div>
                                    <div className="font-bold text-zinc-900">{group.items[0].product?.name || 'Product'}</div>
                                    <span className="inline-flex px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-zinc-100 text-zinc-500 mt-0.5 border border-zinc-200/50">
                                      {group.items[0].product?.productFrom}
                                    </span>
                                  </div>
                                ) : (
                                  <div className="space-y-1">
                                    <div className="flex items-center space-x-1.5">
                                      <span className="text-[11px] font-extrabold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-100">
                                        {group.items.length} Products Combined
                                      </span>
                                    </div>
                                    <div className="space-y-0.5 pl-1 border-l-2 border-indigo-200 max-h-40 overflow-y-auto">
                                      {group.items.map((item: any) => (
                                        <div key={item.id} className="text-xs">
                                          <span className="font-bold text-zinc-800">{item.product?.name || 'Product'}</span>
                                          <span className="text-[10px] font-mono text-zinc-400 ml-1">({item.product?.productFrom})</span>
                                          <span className="text-[11px] font-semibold text-zinc-500 ml-1.5">({item.quantity} {item.product?.unit || 'mtr'}s)</span>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </td>
                              <td className="px-3 py-2 text-right font-mono font-medium text-xs align-top">
                                {isBulk ? (
                                  <span className="text-zinc-400 font-normal">-</span>
                                ) : group.items.length === 1 ? (
                                  `${group.items[0].quantity} ${group.items[0].product?.unit || 'mtr'}s`
                                ) : (
                                  <div>
                                    <div>{group.totalQuantity} total</div>
                                    <div className="text-[10px] font-normal text-zinc-400 font-sans">({group.items.length} items)</div>
                                  </div>
                                )}
                              </td>
                              <td className="px-3 py-2 text-right font-mono text-xs align-top">
                                {isBulk ? <span className="text-zinc-400 font-normal">-</span> : `₹${Math.round(group.totalRawTotal)}`}
                              </td>
                              <td className="px-3 py-2 text-right text-zinc-900 font-mono text-xs align-top">
                                {isBulk ? <span className="text-zinc-400 font-normal">-</span> : `₹${Math.round(group.totalDiscount)}`}
                              </td>
                              <td className="px-3 py-2 text-right font-bold text-zinc-900 font-mono text-xs align-top">
                                {isBulk ? <span className="text-zinc-400 font-normal">-</span> : `₹${Math.round(group.totalDiscountedAmount)}`}
                              </td>
                              <td className="px-3 py-2 text-right font-mono text-xs align-top">
                                {isBulk ? <span className="text-zinc-400 font-normal">-</span> : `₹${Math.round(group.totalExtraCharges)}`}
                              </td>
                              <td className="px-3 py-2 text-right font-bold text-zinc-900 font-mono text-xs align-top">
                                ₹{Math.round(group.totalPrice)}
                              </td>
                              <td className="px-3 py-2 text-right font-bold font-mono text-xs text-emerald-600 align-top">
                                ₹{Math.round(group.receivedAmount)}
                              </td>
                              <td className="px-3 py-2 text-right font-bold font-mono text-xs text-rose-600 align-top">
                                ₹{Math.round(group.dueAmount)}
                              </td>
                              <td className={`px-3 py-2 text-center font-mono font-bold text-xs align-top ${isOverdue ? 'text-rose-600' : 'text-zinc-500'}`}>
                                {daysElapsed} day(s)
                              </td>
                              <td className="px-3 py-2 text-center font-mono font-medium text-xs text-zinc-500 align-top">
                                {selectedClientForBills?.maxDueDays || 30} Days
                              </td>
                              <td className="px-3 py-2 text-center align-top">
                                <button
                                  onClick={async () => {
                                    const saleIds = group.items.map((i: any) => i.id);
                                    await axios.put('/api/sales', { saleIds, isPaid: !group.isPaid });
                                    queryClient.invalidateQueries({ queryKey: ['sales-history'] });
                                    queryClient.invalidateQueries({ queryKey: ['clients'] });
                                    queryClient.invalidateQueries({ queryKey: ['client-ledgers'] });
                                    queryClient.invalidateQueries({ queryKey: ['ledgers'] });
                                  }}
                                  className={`px-3 py-1 text-[10px] font-bold rounded-full border transition-all cursor-pointer inline-flex items-center space-x-1 ${
                                    group.isPaid
                                      ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                                      : 'bg-rose-100 text-rose-800 border-rose-200'
                                  }`}
                                  title="Click to toggle payment status for this bill"
                                >
                                  <span className={`h-1.5 w-1.5 rounded-full ${group.isPaid ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                                  <span>{group.isPaid ? 'PAID' : 'DUE'}</span>
                                </button>
                              </td>
                              <td className="px-3 py-2 text-right no-print align-top">
                                <div className="flex items-center justify-end space-x-2">
                                  <button
                                    onClick={() => shareWhatsApp(group.items[0])}
                                    className="p-1.5 border border-zinc-200 hover:border-emerald-300 hover:bg-emerald-50/20 text-emerald-600 rounded-xl transition-all bg-white shadow-2xs cursor-pointer"
                                    title="Share Invoice on WhatsApp"
                                  >
                                    <FiShare2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Payments Received List Table */}
              <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-sm overflow-hidden mt-6">
                <div className="p-5 border-b border-zinc-150 flex justify-between items-center bg-zinc-50/20">
                  <div>
                    <h3 className="text-sm font-bold text-zinc-900 uppercase tracking-wider">Payments Received &amp; Credit Register</h3>
                    <p className="text-xs text-zinc-500 mt-1">Detailed list of recorded payments and manual credits for this customer.</p>
                  </div>
                </div>

                {ledgersLoading ? (
                  <div className="p-12 text-center text-zinc-400">
                    <FiLoader className="animate-spin h-6 w-6 mx-auto mb-2 text-indigo-500" />
                    <span className="text-xs font-semibold text-zinc-500">Loading payment logs...</span>
                  </div>
                ) : (() => {
                  const creditLedgers = clientLedgers.filter((l: any) => 
                    l.type === 'CREDIT' && (ledgerDeptTab === 'ALL' || l.department === ledgerDeptTab)
                  );
                  if (creditLedgers.length === 0) {
                    return (
                      <div className="p-12 text-center text-zinc-550 text-sm font-semibold">
                        No received payments recorded for this client.
                      </div>
                    );
                  }

                  return (
                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-zinc-100 text-left text-sm">
                        <thead className="bg-zinc-50/40 text-zinc-600 font-bold uppercase tracking-wider text-[10px] border-b border-zinc-100">
                          <tr>
                            <th className="px-3 py-2">Date</th>
                            <th className="px-3 py-2">Payment ID</th>
                            <th className="px-3 py-2 text-right font-semibold">Amount Received</th>
                            <th className="px-3 py-2">Summary / Details</th>
                            <th className="px-3 py-2">Recorded By</th>
                            <th className="px-3 py-2 text-right font-semibold">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-100 bg-white text-zinc-700">
                          {creditLedgers.map((item: any) => (
                            <tr key={item.id} className="hover:bg-zinc-50/10 transition-colors">
                              <td className="px-3 py-2 text-zinc-500 font-mono text-xs">
                                {formatDateShort(item.date)}
                              </td>
                              <td className="px-3 py-2 font-mono font-bold text-zinc-900 text-xs">
                                #PAY-{item.id}
                              </td>
                              <td className="px-3 py-2 text-right font-bold font-mono text-xs text-emerald-700">
                                ₹{item.amount.toFixed(2)}
                              </td>
                              <td className="px-3 py-2 text-zinc-600 max-w-xs truncate" title={item.summary}>
                                {item.summary || <span className="text-zinc-400 italic text-2xs">No notes provided</span>}
                              </td>
                              <td className="px-3 py-2 text-zinc-500 text-xs">
                                <span className="flex items-center space-x-1">
                                  <FiUser className="h-3 w-3 text-zinc-400" />
                                  <span>{item.user?.name || 'Operator'}</span>
                                </span>
                              </td>
                              <td className="px-3 py-2 text-right text-xs">
                                <div className="flex items-center justify-end space-x-1">
                                  <button
                                    onClick={() => {
                                      setEditingPayment(item);
                                      setEditPaymentForm({
                                        id: item.id,
                                        amount: String(item.amount),
                                        date: item.date ? toYYYYMMDD(item.date) : '',
                                        summary: item.summary || '',
                                        department: item.department || 'RE',
                                      });
                                    }}
                                    className="p-1 text-zinc-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                                    title="Edit Payment Log"
                                  >
                                    <FiEdit className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  );
                })()}
              </div>

            </>
          )}
        </div>
      )}

      {/* 3. Clients Directory Tab */}
      {activeTab === 'clients' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-zinc-100 flex flex-wrap justify-between items-center gap-4 bg-zinc-50/20">
              <div>
                <h3 className="text-sm font-bold text-zinc-900 uppercase tracking-wider">Customer Directory</h3>
                <p className="text-xs text-zinc-400 mt-1">Directory of system accounts and active credit terms.</p>
              </div>
              <div className="flex items-center space-x-3 w-full sm:w-auto">
                <div className="relative flex-1 sm:flex-initial">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-zinc-400">
                    <FiSearch className="h-4 w-4" />
                  </span>
                  <input
                    type="text"
                    placeholder="Search name/mobile..."
                    value={clientSearchQuery}
                    onChange={(e) => setClientSearchQuery(e.target.value)}
                    className="pl-9 pr-4 py-2 border border-zinc-200 rounded-xl text-xs w-full sm:w-56 focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-colors text-zinc-800 placeholder-zinc-500 font-medium bg-white"
                  />
                </div>
                <button
                  onClick={() => {
                    setClientForm({
                      name: '',
                      mobileNumber: '',
                      address: '',
                      state: '',
                      pincode: '',
                      maxDueDays: 30,
                    });
                    setClientError('');
                    setClientSuccess('');
                    setIsClientModalOpen(true);
                  }}
                  className="flex items-center px-4 py-2 text-xs font-semibold text-white bg-zinc-900 hover:bg-zinc-800 rounded-xl shadow-sm hover:shadow transition-all cursor-pointer whitespace-nowrap"
                >
                  <FiPlus className="mr-1.5 h-4 w-4" /> Add Customer
                </button>
              </div>
            </div>

            {clientsLoading ? (
              <div className="p-12 text-center text-zinc-400">
                <FiLoader className="animate-spin h-6 w-6 mx-auto mb-2 text-indigo-500" />
                <span className="text-xs font-semibold text-zinc-500">Loading directory...</span>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-zinc-100 text-left text-sm">
                  <thead className="bg-zinc-50/40 text-zinc-600 font-bold uppercase tracking-wider text-[10px] border-b border-zinc-100">
                    <tr>
                      <th className="px-3 py-2">Customer Name</th>
                      <th className="px-3 py-2">Contact Phone</th>
                      <th className="px-3 py-2">Billing Address</th>
                      <th className="px-3 py-2 text-right font-semibold">Max Term Limit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 bg-white text-zinc-700">
                    {(() => {
                      const filtered = clients.filter((c) =>
                        c.name.toLowerCase().includes(clientSearchQuery.toLowerCase()) ||
                        c.mobileNumber.includes(clientSearchQuery)
                      );

                      if (filtered.length === 0) {
                        return (
                          <tr>
                            <td colSpan={4} className="px-6 py-12 text-center text-zinc-500 font-semibold">
                              No customer records found.
                            </td>
                          </tr>
                        );
                      }

                      return filtered.map((cust) => (
                        <tr key={cust.id} className="hover:bg-zinc-50/10 transition-colors">
                          <td className="px-3 py-2 font-bold text-zinc-900">{cust.name}</td>
                          <td className="px-3 py-2 text-zinc-500 font-medium text-xs font-mono">
                            <span className="flex items-center">
                              <span className="mr-1.5 text-zinc-600 font-bold">📞</span>
                              {cust.mobileNumber}
                            </span>
                          </td>
                          <td className="px-3 py-2 text-zinc-500 text-xs">
                            <span className="flex items-start">
                              <span className="mr-1.5 mt-0.5 text-zinc-600 flex-shrink-0">📍</span>
                              <div>
                                <div className="font-semibold text-zinc-800">{cust.address}</div>
                                <div className="text-[10px] text-zinc-500 font-medium mt-0.5">{cust.state} &bull; {cust.pincode}</div>
                              </div>
                            </span>
                          </td>
                          <td className="px-3 py-2 text-right font-bold text-zinc-900 font-mono text-xs">
                            {cust.maxDueDays} Days
                          </td>
                        </tr>
                      ));
                    })()}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal - Quick-Create Customer */}
      {isClientModalOpen && (
        <div className="fixed inset-0 bg-zinc-950/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-zinc-100 shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-5 border-b border-zinc-100 flex justify-between items-center bg-zinc-50/50">
              <h4 className="text-sm font-bold text-zinc-900 uppercase tracking-wider">Quick-Create Customer</h4>
              <button
                onClick={() => setIsClientModalOpen(false)}
                className="text-zinc-400 hover:text-zinc-600 text-xl font-bold transition-colors cursor-pointer focus:outline-none"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleClientSubmit} className="p-6 space-y-4">
              {clientError && (
                <div className="bg-rose-50 text-rose-800 p-3 rounded-xl text-xs font-semibold border border-rose-100">
                  {clientError}
                </div>
              )}

              {clientSuccess && (
                <div className="bg-emerald-50 text-emerald-800 p-3 rounded-xl text-xs font-semibold border border-emerald-100">
                  {clientSuccess}
                </div>
              )}

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                  Customer Name
                </label>
                <input
                  type="text"
                  value={clientForm.name}
                  onChange={(e) => setClientForm({ ...clientForm, name: e.target.value })}
                  placeholder="e.g. Ramesh Patel"
                  className="w-full px-3.5 py-2 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-colors font-medium text-zinc-800 bg-white"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                    Mobile Number
                  </label>
                  <input
                    type="text"
                    value={clientForm.mobileNumber}
                    onChange={(e) => setClientForm({ ...clientForm, mobileNumber: e.target.value })}
                    placeholder="e.g. 9876543210"
                    className="w-full px-3.5 py-2 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-colors font-medium text-zinc-800 font-mono bg-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                    Credit Limit (Days)
                  </label>
                  <input
                    type="number"
                    value={clientForm.maxDueDays}
                    onChange={(e) => setClientForm({ ...clientForm, maxDueDays: Number(e.target.value) })}
                    className="w-full px-3.5 py-2 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-colors font-medium text-zinc-800 font-mono bg-white"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                  Billing Address
                </label>
                <input
                  type="text"
                  value={clientForm.address}
                  onChange={(e) => setClientForm({ ...clientForm, address: e.target.value })}
                  placeholder="e.g. 100 Main St"
                  className="w-full px-3.5 py-2 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-colors font-medium text-zinc-800 bg-white"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                    State
                  </label>
                  <input
                    type="text"
                    value={clientForm.state}
                    onChange={(e) => setClientForm({ ...clientForm, state: e.target.value })}
                    placeholder="e.g. Gujarat"
                    className="w-full px-3.5 py-2 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-colors font-medium text-zinc-800 bg-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                    Pincode
                  </label>
                  <input
                    type="text"
                    value={clientForm.pincode}
                    onChange={(e) => setClientForm({ ...clientForm, pincode: e.target.value })}
                    placeholder="e.g. 380009"
                    className="w-full px-3.5 py-2 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-colors font-medium text-zinc-800 font-mono bg-white"
                    required
                  />
                </div>
              </div>

              <div className="pt-4 flex space-x-3 justify-end">
                <button
                  type="button"
                  onClick={() => setIsClientModalOpen(false)}
                  className="px-4 py-2 border border-zinc-200 hover:bg-zinc-50 text-zinc-500 text-xs font-bold rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createClientMutation.isPending}
                  className="flex items-center px-4 py-2 bg-zinc-900 hover:bg-zinc-800 disabled:bg-zinc-300 text-white text-xs font-bold rounded-xl shadow transition-colors cursor-pointer"
                >
                  {createClientMutation.isPending ? (
                    <FiLoader className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <FiSend className="mr-2 h-4 w-4" />
                  )}
                  Submit Client
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal - Record Payment Received */}
      {isPaymentModalOpen && selectedClientForBills && (
        <div className="fixed inset-0 bg-zinc-950/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-zinc-100 shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-5 border-b border-zinc-100 flex justify-between items-center bg-zinc-50/50">
              <h4 className="text-sm font-bold text-zinc-900 uppercase tracking-wider">Record Payment Received</h4>
              <button
                onClick={() => setIsPaymentModalOpen(false)}
                className="text-zinc-400 hover:text-zinc-600 text-xl font-bold transition-colors cursor-pointer focus:outline-none"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handlePaymentSubmit} className="p-6 space-y-4">
              {paymentError && (
                <div className="bg-rose-50 text-rose-800 p-3 rounded-xl text-xs font-semibold border border-rose-100">
                  {paymentError}
                </div>
              )}

              {paymentSuccess && (
                <div className="bg-emerald-50 text-emerald-800 p-3 rounded-xl text-xs font-semibold border border-emerald-100">
                  {paymentSuccess}
                </div>
              )}

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                  Customer
                </label>
                <div className="text-sm font-black text-zinc-900 bg-zinc-50 px-3.5 py-2 border border-zinc-200 rounded-xl">
                  {selectedClientForBills.name}
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                  Payment Type / Mode
                </label>
                <select
                  value={paymentForm.paymentType}
                  onChange={(e) => setPaymentForm({ ...paymentForm, paymentType: e.target.value as 'Cash' | 'Bank Transfer' | 'UPI' })}
                  className="w-full px-3.5 py-2 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-colors font-semibold text-zinc-800 bg-white cursor-pointer"
                >
                  <option value="Cash">Cash</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="UPI">UPI</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                  Reduce Amount From Bill (Optional)
                </label>
                <select
                  value={paymentForm.targetBillNumber || ''}
                  onChange={(e) => setPaymentForm({ ...paymentForm, targetBillNumber: e.target.value })}
                  className="w-full px-3.5 py-2 border border-zinc-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-colors font-semibold text-zinc-800 bg-white cursor-pointer"
                >
                  <option value="">Oldest Unpaid Bills First (Default FIFO)</option>
                  {(() => {
                    const unpaidBills = salesHistoryList.filter(
                      (s) =>
                        selectedClientForBills &&
                        (Number(s.clientId) === Number(selectedClientForBills.id) || Number(s.client?.id) === Number(selectedClientForBills.id)) &&
                        !s.isPaid
                    );
                    const map = new Map<string, { due: number; dept: string }>();
                    unpaidBills.forEach((s) => {
                      const bNum = s.billNumber || `SALE-${s.id}`;
                      const due = Math.max(0, (s.amount + s.extraCharges) - (s.receivedAmount || 0));
                      const dept = s.product?.productFrom || '';
                      if (!map.has(bNum)) {
                        map.set(bNum, { due: 0, dept });
                      }
                      const existing = map.get(bNum)!;
                      existing.due += due;
                    });
                    return Array.from(map.entries()).map(([bNum, info]) => (
                      <option key={bNum} value={bNum}>
                        Bill #{bNum} — Due ₹{Math.round(info.due)}{info.dept ? ` (${info.dept})` : ''}
                      </option>
                    ));
                  })()}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                  Amount Received (₹)
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-zinc-500 font-bold text-sm">
                    ₹
                  </span>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={paymentForm.amount}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val !== '' && Number(val) < 0) return;
                      setPaymentForm({ ...paymentForm, amount: val });
                    }}
                    placeholder="0.00"
                    className="w-full pl-8 pr-4 py-2 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-colors font-bold text-zinc-800 font-mono bg-white"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                  Payment Date
                </label>
                <input
                  type="date"
                  value={paymentForm.date}
                  onChange={(e) => setPaymentForm({ ...paymentForm, date: e.target.value })}
                  className="w-full px-3.5 py-2 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-colors font-medium text-zinc-800 font-mono bg-white"
                  required
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                  Summary / Payment Details
                </label>
                <textarea
                  value={paymentForm.summary}
                  onChange={(e) => setPaymentForm({ ...paymentForm, summary: e.target.value })}
                  placeholder="e.g. Check #1234 or Bank Transfer reference info..."
                  rows={3}
                  className="w-full px-3.5 py-2 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-colors font-medium text-zinc-800 bg-white"
                />
              </div>

              <div className="pt-4 flex space-x-3 justify-end">
                <button
                  type="button"
                  onClick={() => setIsPaymentModalOpen(false)}
                  className="px-4 py-2 border border-zinc-200 hover:bg-zinc-50 text-zinc-500 text-xs font-bold rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={recordPaymentMutation.isPending}
                  className="flex items-center px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white text-xs font-bold rounded-xl shadow transition-colors cursor-pointer"
                >
                  {recordPaymentMutation.isPending ? (
                    <FiLoader className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <FiCheckCircle className="mr-2 h-4 w-4" />
                  )}
                  Save Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk Monthly Sales & Payment Entry Modal */}
      {isBulkModalOpen && (
        <div className="fixed inset-0 bg-zinc-950/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-zinc-150 shadow-2xl w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-6 border-b border-zinc-150 flex justify-between items-center bg-zinc-50/50">
              <div>
                <h3 className="text-sm font-bold text-zinc-900 uppercase tracking-wider">Bulk Monthly Sales &amp; Payment Entry</h3>
                <p className="text-2xs text-zinc-400 mt-1">Record consolidated monthly totals for previous months</p>
              </div>
              <button
                onClick={() => {
                  setIsBulkModalOpen(false);
                  setBulkFormError('');
                }}
                className="text-zinc-400 hover:text-zinc-800 text-xl font-bold transition-colors cursor-pointer focus:outline-none"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleBulkSubmit} className="p-6 space-y-4 overflow-y-auto flex-1 text-xs">
              {bulkFormError && (
                <div className="bg-rose-50 text-rose-800 p-3 rounded-xl font-semibold border border-rose-100">
                  {bulkFormError}
                </div>
              )}

              {/* Client Name (Searchable Dropdown) */}
              <div className="relative">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                  Client Name
                </label>
                <input
                  type="text"
                  placeholder="Search client by name or mobile..."
                  value={
                    isBulkClientDropdownOpen
                      ? bulkClientSearch
                      : ((clients || []).find((c) => c.id === Number(bulkForm.clientId))?.name || '')
                  }
                  onFocus={() => {
                    setIsBulkClientDropdownOpen(true);
                    setBulkClientSearch('');
                  }}
                  onChange={(e) => setBulkClientSearch(e.target.value)}
                  onBlur={() => setTimeout(() => setIsBulkClientDropdownOpen(false), 200)}
                  className="w-full px-3 py-2 border border-zinc-200 rounded-xl text-sm font-medium text-zinc-800 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-colors placeholder-zinc-400"
                  required
                />
                {isBulkClientDropdownOpen && (
                  <div className="absolute left-0 mt-1.5 w-full bg-white border border-zinc-200 rounded-xl shadow-2xl z-[200] max-h-40 overflow-y-auto divide-y divide-zinc-100 py-1">
                    {(clients || [])
                      .filter((c) => c.name.toLowerCase().includes(bulkClientSearch.toLowerCase()) || (c.mobileNumber && c.mobileNumber.includes(bulkClientSearch)))
                      .map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onMouseDown={() => {
                            setBulkForm({ ...bulkForm, clientId: c.id.toString() });
                            setBulkClientSearch(c.name);
                            setIsBulkClientDropdownOpen(false);
                          }}
                          className="w-full px-4 py-2 text-left text-xs font-semibold hover:bg-indigo-50/70 text-zinc-800 hover:text-indigo-900 flex flex-col cursor-pointer"
                        >
                          <span className="font-bold text-zinc-900">{c.name}</span>
                          <span className="text-[10px] text-zinc-400 font-mono">{c.mobileNumber}</span>
                        </button>
                      ))}
                  </div>
                )}
              </div>

              {/* Month of Sale & RE/PHD Company */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                    Month of Sale
                  </label>
                  <input
                    type="month"
                    value={bulkForm.month}
                    onChange={(e) => setBulkForm({ ...bulkForm, month: e.target.value })}
                    className="w-full px-3 py-2 border border-zinc-200 rounded-xl text-sm font-semibold text-zinc-800 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-colors"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                    Company (RE / PHD)
                  </label>
                  <select
                    value={bulkForm.department}
                    onChange={(e) => setBulkForm({ ...bulkForm, department: e.target.value as 'RE' | 'PHD' })}
                    className="w-full px-3 py-2 border border-zinc-200 rounded-xl text-sm font-semibold text-zinc-800 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-colors cursor-pointer"
                    required
                  >
                    <option value="RE">RE Company</option>
                    <option value="PHD">PHD Company</option>
                  </select>
                </div>
              </div>

              {/* Total Amount of Month Sale & Total Received Amount */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                    Total Amount of Month Sale (₹)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={bulkForm.totalAmount}
                    onChange={(e) => setBulkForm({ ...bulkForm, totalAmount: e.target.value })}
                    placeholder="e.g. 50000"
                    className="w-full px-3 py-2 border border-zinc-200 rounded-xl text-sm font-extrabold text-zinc-800 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-colors text-right"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                    Total Received Amount (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={bulkForm.receivedAmount}
                    onChange={(e) => setBulkForm({ ...bulkForm, receivedAmount: e.target.value })}
                    placeholder="e.g. 30000"
                    className="w-full px-3 py-2 border border-zinc-200 rounded-xl text-sm font-extrabold text-emerald-700 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-colors text-right"
                    required
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-zinc-150 flex space-x-3 justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setIsBulkModalOpen(false);
                    setBulkFormError('');
                  }}
                  className="px-4 py-2 border border-zinc-200 hover:bg-zinc-50 text-zinc-500 font-bold rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={bulkEntryMutation.isPending}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-md transition-all cursor-pointer flex items-center"
                >
                  {bulkEntryMutation.isPending && <FiLoader className="animate-spin mr-2 h-4 w-4" />}
                  Save Bulk Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isLedgerReportModalOpen && selectedClientForBills && (
        <LedgerReportModal
          client={selectedClientForBills}
          sales={clientInvoices}
          ledgers={clientLedgers}
          totalInvoiced={totalInvoiced}
          totalReceived={totalReceived}
          totalDuePayment={totalDuePayment}
          department={ledgerDeptTab !== 'ALL' ? ledgerDeptTab : undefined}
          onClose={() => setIsLedgerReportModalOpen(false)}
        />
      )}

      {/* Edit Payment Log Modal */}
      {editingPayment && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-zinc-100 animate-in fade-in zoom-in duration-200">
            <div className="flex justify-between items-center pb-4 border-b border-zinc-100">
              <div>
                <h3 className="text-base font-bold text-zinc-900 flex items-center gap-2">
                  <FiEdit className="text-indigo-600 h-4 w-4" /> Edit Payment Log (#PAY-{editingPayment.id})
                </h3>
                <p className="text-xs text-zinc-500 mt-0.5">Changing the amount will automatically recalculate all client bill due balances.</p>
              </div>
              <button
                onClick={() => setEditingPayment(null)}
                className="text-zinc-400 hover:text-zinc-600 p-1.5 rounded-lg hover:bg-zinc-100 transition-colors"
              >
                <FiX className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditPayment} className="space-y-4 pt-4 text-xs">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-600 mb-1">
                  Amount Received (₹)
                </label>
                <input
                  type="number"
                  step="any"
                  value={editPaymentForm.amount}
                  onChange={(e) => setEditPaymentForm({ ...editPaymentForm, amount: e.target.value })}
                  className="w-full px-3.5 py-2.5 border border-zinc-300 rounded-xl text-sm font-semibold text-zinc-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-600 mb-1">
                  Date
                </label>
                <input
                  type="date"
                  value={editPaymentForm.date}
                  onChange={(e) => setEditPaymentForm({ ...editPaymentForm, date: e.target.value })}
                  className="w-full px-3.5 py-2.5 border border-zinc-300 rounded-xl text-sm font-semibold text-zinc-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-600 mb-1">
                  Department
                </label>
                <div className="flex bg-zinc-100 p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setEditPaymentForm({ ...editPaymentForm, department: 'RE' })}
                    className={`flex-1 text-center py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                      editPaymentForm.department === 'RE'
                        ? 'bg-zinc-900 text-white shadow-sm'
                        : 'text-zinc-700 hover:text-zinc-900'
                    }`}
                  >
                    RE
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditPaymentForm({ ...editPaymentForm, department: 'PHD' })}
                    className={`flex-1 text-center py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                      editPaymentForm.department === 'PHD'
                        ? 'bg-zinc-900 text-white shadow-sm'
                        : 'text-zinc-700 hover:text-zinc-900'
                    }`}
                  >
                    PHD
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-600 mb-1">
                  Summary / Details
                </label>
                <textarea
                  rows={3}
                  value={editPaymentForm.summary}
                  onChange={(e) => setEditPaymentForm({ ...editPaymentForm, summary: e.target.value })}
                  className="w-full px-3.5 py-2 border border-zinc-300 rounded-xl text-sm font-medium text-zinc-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 resize-none"
                  placeholder="Payment notes or reference"
                />
              </div>

              <div className="flex justify-end space-x-3 pt-3 border-t border-zinc-100">
                <button
                  type="button"
                  onClick={() => setEditingPayment(null)}
                  className="px-4 py-2 text-xs font-bold text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 rounded-xl transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingEditPayment}
                  className="px-5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-xl transition-all shadow-md flex items-center gap-1.5 cursor-pointer"
                >
                  {isSubmittingEditPayment ? <FiLoader className="animate-spin h-3.5 w-3.5" /> : null}
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}

export default function MarketingPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-zinc-50 flex items-center justify-center">
        <div className="flex flex-col items-center">
          <FiLoader className="h-8 w-8 text-indigo-600 animate-spin mb-2" />
          <span className="text-zinc-500 text-xs font-semibold uppercase tracking-wider">Loading Marketing Desk...</span>
        </div>
      </div>
    }>
      <MarketingDashboard />
    </Suspense>
  );
}
