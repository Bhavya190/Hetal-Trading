'use client';

import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import DashboardShell from '@/components/DashboardShell';
import AccountantNav from './components/AccountantNav';
import InvoiceModal from './components/InvoiceModal';
import {
  FiFileText,
  FiBox,
  FiUsers,
  FiPlus,
  FiTrash2,
  FiLoader,
  FiCheckCircle,
  FiTrendingUp,
  FiDollarSign,
  FiRefreshCw
} from 'react-icons/fi';

interface Product {
  id: number;
  name: string;
  serialNumber: string;
  purchasePrice: number;
  unit: string;
  productFrom: 'RE' | 'PHD';
  inventory: number;
}

interface Client {
  id: number;
  name: string;
  mobileNumber: string;
  address: string;
  state: string;
  pincode: string;
  maxDueDays: number;
}

interface BillingItem {
  id: string; // client-side temp UUID/key
  productId: string;
  quantity: number;
  extraCharges: number;
}

export default function AccountantPage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'billing' | 'products' | 'clients'>('billing');
  const [billingDept, setBillingDept] = useState<'RE' | 'PHD'>('RE');
  
  // Billing States
  const [billingClientId, setBillingClientId] = useState('');
  const [billNumber, setBillNumber] = useState('');
  const [billingItems, setBillingItems] = useState<BillingItem[]>([
    { id: '1', productId: '', quantity: 1, extraCharges: 0 }
  ]);
  const [billingError, setBillingError] = useState('');
  const [invoiceSales, setInvoiceSales] = useState<any[] | null>(null);

  // Product Modals
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productForm, setProductForm] = useState({
    name: '',
    serialNumber: '',
    purchasePrice: 0,
    unit: 'meter',
    productFrom: 'RE' as 'RE' | 'PHD',
    inventory: 0
  });
  const [productError, setProductError] = useState('');

  // Client Modals
  const [isClientModalOpen, setIsClientModalOpen] = useState(false);
  const [clientForm, setClientForm] = useState({
    name: '',
    mobileNumber: '',
    address: '',
    state: '',
    pincode: '',
    maxDueDays: 30
  });
  const [clientError, setClientError] = useState('');

  // Generate unique bill number on load
  const generateBillNumber = () => {
    const num = Math.floor(100000 + Math.random() * 900000);
    setBillNumber(`B-${num}`);
  };

  useEffect(() => {
    generateBillNumber();
  }, []);

  // Fetch Products
  const { data: products, isLoading: productsLoading } = useQuery<Product[]>({
    queryKey: ['products'],
    queryFn: async () => {
      const res = await axios.get('/api/products');
      return res.data;
    }
  });

  // Fetch Clients
  const { data: clients, isLoading: clientsLoading } = useQuery<Client[]>({
    queryKey: ['clients'],
    queryFn: async () => {
      const res = await axios.get('/api/clients');
      return res.data;
    }
  });

  // Fetch Sales (Recent History)
  const { data: salesHistory, isLoading: salesLoading } = useQuery<any[]>({
    queryKey: ['sales-history'],
    queryFn: async () => {
      const res = await axios.get('/api/sales');
      return res.data;
    }
  });

  // Filter products by currently selected department
  const filteredProducts = products?.filter((p) => p.productFrom === billingDept) || [];

  // Mutations
  const createProductMutation = useMutation({
    mutationFn: async (data: typeof productForm) => {
      const res = await axios.post('/api/products', data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      setIsProductModalOpen(false);
      setProductForm({
        name: '',
        serialNumber: '',
        purchasePrice: 0,
        unit: 'meter',
        productFrom: 'RE',
        inventory: 0
      });
      setProductError('');
    },
    onError: (err: any) => {
      setProductError(err.response?.data?.error || 'Failed to add product');
    }
  });

  const updateProductMutation = useMutation({
    mutationFn: async (data: Product) => {
      const res = await axios.put('/api/products', data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      setIsProductModalOpen(false);
      setEditingProduct(null);
      setProductError('');
    },
    onError: (err: any) => {
      setProductError(err.response?.data?.error || 'Failed to update product');
    }
  });

  const createClientMutation = useMutation({
    mutationFn: async (data: typeof clientForm) => {
      const res = await axios.post('/api/clients', data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      setIsClientModalOpen(false);
      setClientForm({
        name: '',
        mobileNumber: '',
        address: '',
        state: '',
        pincode: '',
        maxDueDays: 30
      });
      setClientError('');
    },
    onError: (err: any) => {
      setClientError(err.response?.data?.error || 'Failed to add client');
    }
  });

  const generateBillMutation = useMutation({
    mutationFn: async (data: { billNumber: string; clientId: string; items: any[] }) => {
      const res = await axios.post('/api/sales', data);
      return res.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['sales-history'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      setInvoiceSales(data); // Open invoice printable modal
      setBillingItems([{ id: '1', productId: '', quantity: 1, extraCharges: 0 }]);
      setBillingClientId('');
      setBillingError('');
      generateBillNumber(); // Prepare next bill number
    },
    onError: (err: any) => {
      setBillingError(err.response?.data?.error || 'Failed to process transaction');
    }
  });

  // Spreadsheet row manipulation handlers
  const handleAddRow = () => {
    const newId = (billingItems.length + 1).toString();
    setBillingItems([
      ...billingItems,
      { id: newId, productId: '', quantity: 1, extraCharges: 0 }
    ]);
  };

  const handleRemoveRow = (rowId: string) => {
    if (billingItems.length === 1) return; // Keep at least one row
    setBillingItems(billingItems.filter((item) => item.id !== rowId));
  };

  const handleRowChange = (rowId: string, field: keyof BillingItem, value: any) => {
    setBillingItems(
      billingItems.map((item) => {
        if (item.id === rowId) {
          return {
            ...item,
            [field]: value
          };
        }
        return item;
      })
    );
  };

  const handleBillingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setBillingError('');

    if (!billingClientId) {
      setBillingError('Please select a client for billing.');
      return;
    }
    if (!billNumber) {
      setBillingError('Bill number is required.');
      return;
    }

    // Validate each row
    for (const item of billingItems) {
      if (!item.productId) {
        setBillingError('Please select a product for all rows.');
        return;
      }
      if (item.quantity <= 0) {
        setBillingError('Quantity must be greater than 0.');
        return;
      }
      // Check stock locally
      const product = products?.find((p) => p.id === Number(item.productId));
      if (product && product.inventory < item.quantity) {
        setBillingError(`Insufficient inventory for ${product.name}. Available: ${product.inventory}`);
        return;
      }
    }

    const payload = {
      billNumber,
      clientId: billingClientId,
      items: billingItems.map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
        extraCharges: item.extraCharges
      }))
    };

    generateBillMutation.mutate(payload);
  };

  // Helper calculation for grand total in billing form
  const getBillingTotals = () => {
    let sub = 0;
    let extra = 0;
    billingItems.forEach((item) => {
      const product = products?.find((p) => p.id === Number(item.productId));
      if (product) {
        sub += item.quantity * product.purchasePrice;
      }
      extra += Number(item.extraCharges) || 0;
    });
    return { sub, extra, grand: sub + extra };
  };

  const totals = getBillingTotals();

  // Product edit setup
  const openEditProduct = (prod: Product) => {
    setEditingProduct(prod);
    setIsProductModalOpen(true);
  };

  return (
    <DashboardShell sidebarNav={<AccountantNav />} title="Accountant Billing & Catalog Panel">
      
      {/* Tab Navigation header */}
      <div className="border-b border-zinc-200 bg-white px-6 py-4 rounded-xl shadow-sm border flex flex-wrap justify-between items-center gap-4">
        <div className="flex space-x-1">
          <button
            onClick={() => setActiveTab('billing')}
            className={`flex items-center px-4 py-2 text-sm font-semibold rounded-lg transition-colors ${
              activeTab === 'billing'
                ? 'bg-zinc-900 text-white'
                : 'text-zinc-600 hover:bg-zinc-100'
            }`}
          >
            <FiFileText className="mr-2" />
            Billing Desk
          </button>
          <button
            onClick={() => setActiveTab('products')}
            className={`flex items-center px-4 py-2 text-sm font-semibold rounded-lg transition-colors ${
              activeTab === 'products'
                ? 'bg-zinc-900 text-white'
                : 'text-zinc-600 hover:bg-zinc-100'
            }`}
          >
            <FiBox className="mr-2" />
            Product Catalog
          </button>
          <button
            onClick={() => setActiveTab('clients')}
            className={`flex items-center px-4 py-2 text-sm font-semibold rounded-lg transition-colors ${
              activeTab === 'clients'
                ? 'bg-zinc-900 text-white'
                : 'text-zinc-600 hover:bg-zinc-100'
            }`}
          >
            <FiUsers className="mr-2" />
            Client Directory
          </button>
        </div>

        {/* Tab specific action buttons */}
        <div>
          {activeTab === 'products' && (
            <button
              onClick={() => {
                setEditingProduct(null);
                setProductForm({
                  name: '',
                  serialNumber: '',
                  purchasePrice: 0,
                  unit: 'meter',
                  productFrom: 'RE',
                  inventory: 0
                });
                setIsProductModalOpen(true);
              }}
              className="flex items-center px-4 py-2 text-sm font-semibold text-white bg-zinc-900 hover:bg-zinc-800 rounded-lg shadow-sm transition-colors"
            >
              <FiPlus className="mr-2" /> Add Product
            </button>
          )}
          {activeTab === 'clients' && (
            <button
              onClick={() => setIsClientModalOpen(true)}
              className="flex items-center px-4 py-2 text-sm font-semibold text-white bg-zinc-900 hover:bg-zinc-800 rounded-lg shadow-sm transition-colors"
            >
              <FiPlus className="mr-2" /> Add Client
            </button>
          )}
        </div>
      </div>

      {/* Tab 1: Billing Workspace */}
      {activeTab === 'billing' && (
        <div className="space-y-6">
          <form onSubmit={handleBillingSubmit} className="space-y-6">
            
            {/* Header & Meta selection */}
            <div className="bg-white p-6 rounded-xl border border-zinc-200 shadow-sm space-y-4">
              <h3 className="text-base font-bold text-zinc-950">1. Select Invoice Parameters</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                
                {/* Department toggle */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                    Department
                  </label>
                  <div className="flex border border-zinc-300 rounded-lg p-1 bg-zinc-50">
                    <button
                      type="button"
                      onClick={() => {
                        setBillingDept('RE');
                        setBillingItems([{ id: '1', productId: '', quantity: 1, extraCharges: 0 }]);
                      }}
                      className={`flex-1 text-center py-1.5 text-xs font-bold rounded-md transition-colors ${
                        billingDept === 'RE'
                          ? 'bg-blue-600 text-white shadow-sm'
                          : 'text-zinc-600 hover:text-zinc-900'
                      }`}
                    >
                      RE Dept
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setBillingDept('PHD');
                        setBillingItems([{ id: '1', productId: '', quantity: 1, extraCharges: 0 }]);
                      }}
                      className={`flex-1 text-center py-1.5 text-xs font-bold rounded-md transition-colors ${
                        billingDept === 'PHD'
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : 'text-zinc-600 hover:text-zinc-900'
                      }`}
                    >
                      PHD Dept
                    </button>
                  </div>
                </div>

                {/* Client dropdown */}
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                    Select Client (Shared)
                  </label>
                  {clientsLoading ? (
                    <div className="py-2.5 text-zinc-500 text-sm flex items-center">
                      <FiLoader className="animate-spin mr-2" /> Loading clients...
                    </div>
                  ) : (
                    <select
                      value={billingClientId}
                      onChange={(e) => setBillingClientId(e.target.value)}
                      className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-1 focus:ring-zinc-950 focus:border-zinc-950"
                      required
                    >
                      <option value="">-- Choose Client --</option>
                      {clients?.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.mobileNumber})
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {/* Bill number input */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                    Bill / Invoice Number
                  </label>
                  <div className="flex space-x-2">
                    <input
                      type="text"
                      value={billNumber}
                      onChange={(e) => setBillNumber(e.target.value)}
                      className="flex-1 px-3 py-2 border border-zinc-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-1 focus:ring-zinc-950 focus:border-zinc-950 font-semibold"
                      required
                    />
                    <button
                      type="button"
                      onClick={generateBillNumber}
                      className="px-3 border border-zinc-300 hover:bg-zinc-100 rounded-lg text-zinc-600 transition-colors"
                      title="Generate new number"
                    >
                      <FiRefreshCw />
                    </button>
                  </div>
                </div>

              </div>
            </div>

            {/* Interactive Billing spreadsheet table */}
            <div className="bg-white rounded-xl border border-zinc-200 shadow-sm overflow-hidden">
              <div className="p-6 border-b border-zinc-200 flex justify-between items-center bg-zinc-50/50">
                <div>
                  <h3 className="text-base font-bold text-zinc-950">2. Sales Entries Grid</h3>
                  <p className="text-sm text-zinc-500 mt-1">
                    Fill the details. Products are limited to the selected <span className="font-semibold text-zinc-800">{billingDept}</span> department.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddRow}
                  className="flex items-center px-3 py-1.5 text-xs font-semibold border border-zinc-300 hover:bg-zinc-100 rounded-lg transition-colors bg-white shadow-sm"
                >
                  <FiPlus className="mr-1.5" /> Add Item
                </button>
              </div>

              {billingError && (
                <div className="m-6 bg-red-50 text-red-800 p-3 rounded-lg text-xs font-semibold border border-red-200">
                  {billingError}
                </div>
              )}

              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-zinc-200 text-left text-sm">
                  <thead className="bg-zinc-50 text-zinc-500 font-medium uppercase tracking-wider text-xs">
                    <tr>
                      <th className="px-6 py-4 w-[40%]">Product Name</th>
                      <th className="px-6 py-4 w-[15%]">Serial / SKU</th>
                      <th className="px-6 py-4 w-[15%] text-right">Qty (Meters)</th>
                      <th className="px-6 py-4 w-[15%] text-right">Extra Charges ($)</th>
                      <th className="px-6 py-4 w-[15%] text-right">Total Amount</th>
                      <th className="px-6 py-4 text-center w-[10%]">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200 bg-white text-zinc-900">
                    {billingItems.map((item) => {
                      const selectedProduct = products?.find((p) => p.id === Number(item.productId));
                      const serial = selectedProduct?.serialNumber || '-';
                      const price = selectedProduct?.purchasePrice || 0;
                      const unit = selectedProduct?.unit || 'meter';
                      const rowTotal = item.quantity * price + Number(item.extraCharges || 0);

                      return (
                        <tr key={item.id} className="hover:bg-zinc-50/20 transition-colors">
                          <td className="px-6 py-3">
                            <select
                              value={item.productId}
                              onChange={(e) => handleRowChange(item.id, 'productId', e.target.value)}
                              className="w-full px-2 py-1.5 border border-zinc-200 rounded bg-white text-sm focus:outline-none focus:ring-1 focus:ring-zinc-900"
                              required
                            >
                              <option value="">-- Select Product --</option>
                              {filteredProducts.map((p) => (
                                <option key={p.id} value={p.id}>
                                  {p.name} (${p.purchasePrice.toFixed(2)} / {p.unit}) - Stock: {p.inventory}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="px-6 py-3 text-zinc-500 font-medium text-xs">
                            {serial}
                          </td>
                          <td className="px-6 py-3 text-right">
                            <div className="flex items-center justify-end space-x-1">
                              <input
                                type="number"
                                step="any"
                                min={0.01}
                                value={item.quantity}
                                onChange={(e) => handleRowChange(item.id, 'quantity', Number(e.target.value))}
                                className="w-20 px-2 py-1 border border-zinc-200 rounded text-right text-sm"
                                required
                              />
                              <span className="text-2xs text-zinc-400 font-medium">{unit}s</span>
                            </div>
                          </td>
                          <td className="px-6 py-3 text-right">
                            <input
                              type="number"
                              step="any"
                              min={0}
                              value={item.extraCharges}
                              onChange={(e) => handleRowChange(item.id, 'extraCharges', Number(e.target.value))}
                              className="w-20 px-2 py-1 border border-zinc-200 rounded text-right text-sm"
                              required
                            />
                          </td>
                          <td className="px-6 py-3 text-right font-bold text-zinc-950">
                            ${rowTotal.toFixed(2)}
                          </td>
                          <td className="px-6 py-3 text-center">
                            <button
                              type="button"
                              onClick={() => handleRemoveRow(item.id)}
                              disabled={billingItems.length === 1}
                              className="text-red-500 hover:text-red-700 disabled:text-zinc-300 p-1 transition-colors"
                            >
                              <FiTrash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Grid footer summary totals */}
              <div className="p-6 border-t border-zinc-200 bg-zinc-50/50 flex flex-col md:flex-row md:justify-between gap-4 items-center">
                <div className="flex space-x-6 text-xs text-zinc-500">
                  <div>
                    <span>Items Subtotal: </span>
                    <span className="font-bold text-zinc-900">${totals.sub.toFixed(2)}</span>
                  </div>
                  <div>
                    <span>Total Extra Charges: </span>
                    <span className="font-bold text-zinc-900">${totals.extra.toFixed(2)}</span>
                  </div>
                </div>

                <div className="flex items-center space-x-6">
                  <div className="text-right">
                    <span className="text-xs text-zinc-400 block font-medium">Grand Total</span>
                    <span className="text-2xl font-black text-emerald-600">${totals.grand.toFixed(2)}</span>
                  </div>
                  <button
                    type="submit"
                    disabled={generateBillMutation.isPending}
                    className="flex items-center px-6 py-2.5 bg-zinc-900 hover:bg-zinc-800 disabled:bg-zinc-400 text-white font-bold rounded-lg shadow transition-colors"
                  >
                    {generateBillMutation.isPending && (
                      <FiLoader className="mr-2 animate-spin" />
                    )}
                    Generate Bill
                  </button>
                </div>
              </div>
            </div>

          </form>

          {/* Sales History ledger at the bottom */}
          <div className="bg-white rounded-xl border border-zinc-200 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-zinc-200">
              <h3 className="text-base font-bold text-zinc-950">Daily Sales Logs</h3>
              <p className="text-sm text-zinc-500 mt-1">Audit log of sales bookings transacted by this desk.</p>
            </div>
            {salesLoading ? (
              <div className="p-12 text-center text-zinc-400">
                <FiLoader className="animate-spin h-6 w-6 mx-auto mb-2" /> Loading ledger...
              </div>
            ) : salesHistory?.length === 0 ? (
              <div className="p-12 text-center text-zinc-500">No records found.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-zinc-200 text-left text-sm">
                  <thead className="bg-zinc-50 text-zinc-500 font-medium uppercase tracking-wider text-2xs">
                    <tr>
                      <th className="px-6 py-3.5">Bill Number</th>
                      <th className="px-6 py-3.5">Date</th>
                      <th className="px-6 py-3.5">Client</th>
                      <th className="px-6 py-3.5">Product Name</th>
                      <th className="px-6 py-3.5 text-right">Quantity</th>
                      <th className="px-6 py-3.5 text-right">Extra Charges</th>
                      <th className="px-6 py-3.5 text-right">Row Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200 bg-white text-zinc-800">
                    {salesHistory?.slice(0, 10).map((sale) => (
                      <tr key={sale.id} className="hover:bg-zinc-50/20 transition-colors">
                        <td className="px-6 py-3.5 font-bold text-zinc-900">{sale.billNumber}</td>
                        <td className="px-6 py-3.5 text-zinc-500">
                          {new Date(sale.date).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-3.5 font-semibold text-zinc-950">{sale.client.name}</td>
                        <td className="px-6 py-3.5">{sale.product.name}</td>
                        <td className="px-6 py-3.5 text-right">
                          {sale.quantity} {sale.product.unit}s
                        </td>
                        <td className="px-6 py-3.5 text-right text-zinc-500">
                          ${sale.extraCharges.toFixed(2)}
                        </td>
                        <td className="px-6 py-3.5 text-right font-bold text-emerald-600">
                          ${(sale.amount + sale.extraCharges).toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 2: Product Management */}
      {activeTab === 'products' && (
        <div className="bg-white rounded-xl border border-zinc-200 shadow-sm overflow-hidden">
          {productsLoading ? (
            <div className="p-12 text-center text-zinc-400">
              <FiLoader className="animate-spin h-6 w-6 mx-auto mb-2" /> Loading catalog...
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-zinc-200 text-left text-sm">
                <thead className="bg-zinc-50 text-zinc-500 font-medium uppercase tracking-wider text-xs">
                  <tr>
                    <th className="px-6 py-4">Serial Number</th>
                    <th className="px-6 py-4">Product Name</th>
                    <th className="px-6 py-4 text-right">Rate / Price</th>
                    <th className="px-6 py-4">Unit</th>
                    <th className="px-6 py-4">Department</th>
                    <th className="px-6 py-4 text-right">Stock / Inventory</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 bg-white text-zinc-950">
                  {products?.map((prod) => (
                    <tr key={prod.id} className="hover:bg-zinc-50/50 transition-colors">
                      <td className="px-6 py-4 font-mono font-semibold text-zinc-600">{prod.serialNumber}</td>
                      <td className="px-6 py-4 font-bold text-zinc-950">{prod.name}</td>
                      <td className="px-6 py-4 text-right font-semibold text-emerald-700">
                        ${prod.purchasePrice.toFixed(2)}
                      </td>
                      <td className="px-6 py-4 text-zinc-500">per {prod.unit}</td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded text-xs font-bold ${
                            prod.productFrom === 'RE'
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {prod.productFrom}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span
                          className={`font-semibold ${
                            prod.inventory < 10 ? 'text-red-600 font-bold' : 'text-zinc-900'
                          }`}
                        >
                          {prod.inventory} {prod.unit}s
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          onClick={() => openEditProduct(prod)}
                          className="text-xs font-semibold text-zinc-600 hover:text-zinc-900 underline"
                        >
                          Update
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Client Directory */}
      {activeTab === 'clients' && (
        <div className="bg-white rounded-xl border border-zinc-200 shadow-sm overflow-hidden">
          {clientsLoading ? (
            <div className="p-12 text-center text-zinc-400">
              <FiLoader className="animate-spin h-6 w-6 mx-auto mb-2" /> Loading clients...
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-zinc-200 text-left text-sm">
                <thead className="bg-zinc-50 text-zinc-500 font-medium uppercase tracking-wider text-xs">
                  <tr>
                    <th className="px-6 py-4">Client Name</th>
                    <th className="px-6 py-4">Mobile Number</th>
                    <th className="px-6 py-4">Billing Address</th>
                    <th className="px-6 py-4">State</th>
                    <th className="px-6 py-4">Pincode</th>
                    <th className="px-6 py-4 text-right">Max Due Days</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 bg-white text-zinc-950">
                  {clients?.map((c) => (
                    <tr key={c.id} className="hover:bg-zinc-50/50 transition-colors">
                      <td className="px-6 py-4 font-bold text-zinc-950">{c.name}</td>
                      <td className="px-6 py-4 text-zinc-600">{c.mobileNumber}</td>
                      <td className="px-6 py-4 text-zinc-500">{c.address}</td>
                      <td className="px-6 py-4 text-zinc-600">{c.state}</td>
                      <td className="px-6 py-4 text-zinc-600">{c.pincode}</td>
                      <td className="px-6 py-4 text-right font-semibold text-zinc-900">
                        {c.maxDueDays} Days
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Printable Invoice Overlay Modal */}
      {invoiceSales && (
        <InvoiceModal sales={invoiceSales} onClose={() => setInvoiceSales(null)} />
      )}

      {/* Product Creation/Edition Modal */}
      {isProductModalOpen && (
        <div className="fixed inset-0 bg-zinc-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-zinc-200 shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-6 border-b border-zinc-200 flex justify-between items-center bg-zinc-50">
              <h4 className="text-base font-bold text-zinc-950">
                {editingProduct ? 'Update Product Catalog' : 'Add New Product'}
              </h4>
              <button
                onClick={() => setIsProductModalOpen(false)}
                className="text-zinc-400 hover:text-zinc-500 text-lg font-semibold"
              >
                &times;
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (editingProduct) {
                  updateProductMutation.mutate(editingProduct);
                } else {
                  createProductMutation.mutate(productForm);
                }
              }}
              className="p-6 space-y-4"
            >
              {productError && (
                <div className="bg-red-50 text-red-800 p-3 rounded-lg text-xs font-semibold border border-red-200">
                  {productError}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                  Product Name
                </label>
                <input
                  type="text"
                  value={editingProduct ? editingProduct.name : productForm.name}
                  onChange={(e) => {
                    if (editingProduct) {
                      setEditingProduct({ ...editingProduct, name: e.target.value });
                    } else {
                      setProductForm({ ...productForm, name: e.target.value });
                    }
                  }}
                  className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-1 focus:ring-zinc-950"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                  Serial Number (SKU)
                </label>
                <input
                  type="text"
                  value={editingProduct ? editingProduct.serialNumber : productForm.serialNumber}
                  onChange={(e) => {
                    if (editingProduct) {
                      setEditingProduct({ ...editingProduct, serialNumber: e.target.value });
                    } else {
                      setProductForm({ ...productForm, serialNumber: e.target.value });
                    }
                  }}
                  className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-1 focus:ring-zinc-950"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                    Purchase Price ($)
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={editingProduct ? editingProduct.purchasePrice : productForm.purchasePrice}
                    onChange={(e) => {
                      if (editingProduct) {
                        setEditingProduct({ ...editingProduct, purchasePrice: Number(e.target.value) });
                      } else {
                        setProductForm({ ...productForm, purchasePrice: Number(e.target.value) });
                      }
                    }}
                    className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-1 focus:ring-zinc-950"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                    Measuring Unit
                  </label>
                  <input
                    type="text"
                    value={editingProduct ? editingProduct.unit : productForm.unit}
                    onChange={(e) => {
                      if (editingProduct) {
                        setEditingProduct({ ...editingProduct, unit: e.target.value });
                      } else {
                        setProductForm({ ...productForm, unit: e.target.value });
                      }
                    }}
                    className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-1 focus:ring-zinc-950"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                    Department
                  </label>
                  <select
                    value={editingProduct ? editingProduct.productFrom : productForm.productFrom}
                    onChange={(e) => {
                      const val = e.target.value as 'RE' | 'PHD';
                      if (editingProduct) {
                        setEditingProduct({ ...editingProduct, productFrom: val });
                      } else {
                        setProductForm({ ...productForm, productFrom: val });
                      }
                    }}
                    className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-1 focus:ring-zinc-950"
                    required
                  >
                    <option value="RE">RE</option>
                    <option value="PHD">PHD</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                    Inventory Stock
                  </label>
                  <input
                    type="number"
                    value={editingProduct ? editingProduct.inventory : productForm.inventory}
                    onChange={(e) => {
                      if (editingProduct) {
                        setEditingProduct({ ...editingProduct, inventory: Number(e.target.value) });
                      } else {
                        setProductForm({ ...productForm, inventory: Number(e.target.value) });
                      }
                    }}
                    className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-1 focus:ring-zinc-950"
                    required
                  />
                </div>
              </div>

              <div className="pt-4 flex space-x-3 justify-end">
                <button
                  type="button"
                  onClick={() => setIsProductModalOpen(false)}
                  className="px-4 py-2 border border-zinc-300 hover:bg-zinc-50 text-zinc-700 text-sm font-semibold rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createProductMutation.isPending || updateProductMutation.isPending}
                  className="flex items-center px-4 py-2 bg-zinc-900 hover:bg-zinc-800 disabled:bg-zinc-400 text-white text-sm font-semibold rounded-lg shadow-sm transition-colors"
                >
                  {(createProductMutation.isPending || updateProductMutation.isPending) && (
                    <FiLoader className="mr-2 animate-spin" />
                  )}
                  Save Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Client Creation Modal */}
      {isClientModalOpen && (
        <div className="fixed inset-0 bg-zinc-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-zinc-200 shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-6 border-b border-zinc-200 flex justify-between items-center bg-zinc-50">
              <h4 className="text-base font-bold text-zinc-950">Add New Client</h4>
              <button
                onClick={() => setIsClientModalOpen(false)}
                className="text-zinc-400 hover:text-zinc-500 text-lg font-semibold"
              >
                &times;
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                createClientMutation.mutate(clientForm);
              }}
              className="p-6 space-y-4"
            >
              {clientError && (
                <div className="bg-red-50 text-red-800 p-3 rounded-lg text-xs font-semibold border border-red-200">
                  {clientError}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                  Client Name
                </label>
                <input
                  type="text"
                  value={clientForm.name}
                  onChange={(e) => setClientForm({ ...clientForm, name: e.target.value })}
                  placeholder="e.g. Ramesh Patel"
                  className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-1 focus:ring-zinc-950"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                    Mobile Number
                  </label>
                  <input
                    type="text"
                    value={clientForm.mobileNumber}
                    onChange={(e) => setClientForm({ ...clientForm, mobileNumber: e.target.value })}
                    placeholder="9876543210"
                    className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-1 focus:ring-zinc-950"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                    Max Due Cycle (Days)
                  </label>
                  <input
                    type="number"
                    value={clientForm.maxDueDays}
                    onChange={(e) => setClientForm({ ...clientForm, maxDueDays: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-1 focus:ring-zinc-950"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                  Billing Address
                </label>
                <input
                  type="text"
                  value={clientForm.address}
                  onChange={(e) => setClientForm({ ...clientForm, address: e.target.value })}
                  placeholder="100 Main St"
                  className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-1 focus:ring-zinc-950"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                    State
                  </label>
                  <input
                    type="text"
                    value={clientForm.state}
                    onChange={(e) => setClientForm({ ...clientForm, state: e.target.value })}
                    placeholder="Gujarat"
                    className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-1 focus:ring-zinc-950"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                    Pincode
                  </label>
                  <input
                    type="text"
                    value={clientForm.pincode}
                    onChange={(e) => setClientForm({ ...clientForm, pincode: e.target.value })}
                    placeholder="380009"
                    className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-1 focus:ring-zinc-950"
                    required
                  />
                </div>
              </div>

              <div className="pt-4 flex space-x-3 justify-end">
                <button
                  type="button"
                  onClick={() => setIsClientModalOpen(false)}
                  className="px-4 py-2 border border-zinc-300 hover:bg-zinc-50 text-zinc-700 text-sm font-semibold rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createClientMutation.isPending}
                  className="flex items-center px-4 py-2 bg-zinc-900 hover:bg-zinc-800 disabled:bg-zinc-400 text-white text-sm font-semibold rounded-lg shadow-sm transition-colors"
                >
                  {createClientMutation.isPending && (
                    <FiLoader className="mr-2 animate-spin" />
                  )}
                  Save Client
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </DashboardShell>
  );
}
