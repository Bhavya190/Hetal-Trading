'use client';

import React, { useState, Suspense } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import DashboardShell from '@/components/DashboardShell';
import MarketingCards from './components/MarketingCards';
import { useSearchParams } from 'next/navigation';
import { 
  FiPlus, 
  FiLoader, 
  FiMail, 
  FiLayers, 
  FiSend, 
  FiCheckCircle, 
  FiTarget, 
  FiUsers, 
  FiMapPin, 
  FiPhone 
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

function MarketingDashboard() {
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const activeTab = searchParams.get('tab') || 'leads';

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    mobileNumber: '',
    address: '',
    state: '',
    pincode: '',
    maxDueDays: 30,
  });
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  // Fetch Clients list
  const { data: clients, isLoading: clientsLoading } = useQuery<ClientData[]>({
    queryKey: ['clients'],
    queryFn: async () => {
      const res = await axios.get('/api/clients');
      return res.data;
    },
  });

  // Create Client Mutation
  const createClientMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const res = await axios.post('/api/clients', data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      setFormData({
        name: '',
        mobileNumber: '',
        address: '',
        state: '',
        pincode: '',
        maxDueDays: 30,
      });
      setFormError('');
      setFormSuccess('Lead created successfully!');
      setTimeout(() => setFormSuccess(''), 3000);
      setIsModalOpen(false);
    },
    onError: (err: any) => {
      setFormError(err.response?.data?.error || 'Failed to create lead');
    },
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.name === 'maxDueDays' ? Number(e.target.value) : e.target.value,
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.mobileNumber || !formData.address || !formData.state || !formData.pincode) {
      setFormError('All fields (except address details) are required');
      return;
    }
    createClientMutation.mutate(formData);
  };

  const campaigns = [
    {
      name: 'Summer Outreach 2026',
      status: 'Active',
      channel: 'SMS Broadcasting',
      reach: '10,000 contacts',
      conversion: '2.4%',
      bg: 'border-emerald-200/60 bg-emerald-50/10 dark:bg-emerald-950/20',
      badge: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    },
    {
      name: 'Enterprise Webinar Promo',
      status: 'Active',
      channel: 'Direct Calling List',
      reach: '2,500 target profiles',
      conversion: '4.8%',
      bg: 'border-indigo-200/60 bg-indigo-50/10 dark:bg-indigo-950/20',
      badge: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    },
    {
      name: 'Q3 Product Launch Promo',
      status: 'Scheduled',
      channel: 'Multi-channel Ads',
      reach: '15,000 estimated',
      conversion: 'N/A',
      bg: 'border-zinc-200/60 bg-zinc-50/20 dark:bg-zinc-900/20',
      badge: 'bg-zinc-100 text-zinc-800 border-zinc-200',
    },
  ];

  const getTabTitle = () => {
    return activeTab === 'campaigns' ? 'Campaign Tracker & Metrics' : 'Lead & Prospect Registry';
  };

  return (
    <DashboardShell title={getTabTitle()}>
      {/* Marketing Cards stats */}
      <MarketingCards customerCount={clients?.length ?? 0} isLoading={clientsLoading} />

      {activeTab === 'leads' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          {/* Lead Directory Table Card */}
          <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-zinc-100 flex flex-wrap justify-between items-center gap-4 bg-zinc-50/20">
              <div>
                <h3 className="text-sm font-bold text-zinc-900 uppercase tracking-wider">Prospect Registry</h3>
                <p className="text-xs text-zinc-400 mt-1">Directory of acquired leads and enterprise prospects.</p>
              </div>
              <button
                onClick={() => setIsModalOpen(true)}
                className="flex items-center px-4 py-2 text-xs font-semibold text-white bg-zinc-900 hover:bg-zinc-800 rounded-xl shadow-sm hover:shadow transition-all cursor-pointer"
              >
                <FiPlus className="mr-1.5 h-4 w-4" /> Add Prospect
              </button>
            </div>

            {formSuccess && (
              <div className="m-6 bg-emerald-50 text-emerald-800 p-3.5 rounded-xl text-xs font-semibold border border-emerald-100 flex items-center">
                <FiCheckCircle className="mr-1.5 h-4 w-4" />
                {formSuccess}
              </div>
            )}

            {clientsLoading ? (
              <div className="p-12 text-center text-zinc-400">
                <FiLoader className="animate-spin h-6 w-6 mx-auto mb-2 text-indigo-500" />
                <span className="text-xs font-semibold text-zinc-500">Loading prospects...</span>
              </div>
            ) : clients?.length === 0 ? (
              <div className="p-12 text-center text-zinc-500 text-sm font-medium">
                No prospects registered in the system database yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-zinc-100 text-left text-sm">
                  <thead className="bg-zinc-50/40 text-zinc-600 font-bold uppercase tracking-wider text-[10px] border-b border-zinc-100">
                    <tr>
                      <th className="px-6 py-4">Client Name</th>
                      <th className="px-6 py-4">Contact Phone</th>
                      <th className="px-6 py-4">Billing Address</th>
                      <th className="px-6 py-4 text-right font-semibold">Max Term Limit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 bg-white text-zinc-700">
                    {clients?.map((cust) => (
                      <tr key={cust.id} className="hover:bg-zinc-50/10 transition-colors">
                        <td className="px-6 py-4 font-bold text-zinc-900">{cust.name}</td>
                        <td className="px-6 py-4 text-zinc-500 font-medium text-xs font-mono">
                          <span className="flex items-center">
                            <FiPhone className="mr-1.5 text-zinc-600" />
                            {cust.mobileNumber}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-zinc-500 text-xs">
                          <span className="flex items-start">
                            <FiMapPin className="mr-1.5 mt-0.5 text-zinc-600 flex-shrink-0" />
                            <div>
                              <div className="font-semibold text-zinc-800">{cust.address}</div>
                              <div className="text-[10px] text-zinc-500 font-medium mt-0.5">{cust.state} &bull; {cust.pincode}</div>
                            </div>
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right font-bold text-zinc-900 font-mono text-xs">
                          {cust.maxDueDays} Days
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

      {activeTab === 'campaigns' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-sm space-y-6">
            <div>
              <h3 className="text-sm font-bold text-zinc-900 uppercase tracking-wider">Outreach & Branding Tracks</h3>
              <p className="text-xs text-zinc-400 mt-1">Status of scheduled outreach campaigns and marketing lists.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {campaigns.map((camp) => (
                <div
                  key={camp.name}
                  className={`p-5 border rounded-2xl space-y-4 flex flex-col justify-between hover:shadow-md transition-all duration-300 ${camp.bg}`}
                >
                  <div className="flex justify-between items-start">
                    <span className="font-bold text-sm text-zinc-900 leading-tight">{camp.name}</span>
                    <span className={`px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider rounded-md border ${camp.badge}`}>
                      {camp.status}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-[10px] text-zinc-500 font-bold uppercase tracking-wider border-t border-zinc-150/40 pt-3">
                    <span className="flex items-center">
                      <FiLayers className="mr-1 h-3.5 w-3.5 text-zinc-400" /> {camp.channel}
                    </span>
                    <span>{camp.reach}</span>
                  </div>
                  {camp.conversion !== 'N/A' && (
                    <div className="flex justify-between items-center text-[10px] text-zinc-500 font-bold border-t border-zinc-150/40 pt-2.5">
                      <span>Conversion Rate:</span>
                      <span className="text-emerald-600 font-mono font-bold text-xs">{camp.conversion}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal - Quick-Create Lead */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-zinc-950/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-zinc-100 shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-5 border-b border-zinc-100 flex justify-between items-center bg-zinc-50/50">
              <h4 className="text-sm font-bold text-zinc-900 uppercase tracking-wider">Quick-Create Lead</h4>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-zinc-400 hover:text-zinc-600 text-xl font-bold transition-colors cursor-pointer"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {formError && (
                <div className="bg-rose-50 text-rose-800 p-3 rounded-xl text-xs font-semibold border border-rose-100">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                  Lead / Client Name
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="e.g. Ramesh Patel"
                  className="w-full px-3.5 py-2 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-colors font-medium text-zinc-800"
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
                    name="mobileNumber"
                    value={formData.mobileNumber}
                    onChange={handleInputChange}
                    placeholder="e.g. 9876543210"
                    className="w-full px-3.5 py-2 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-colors font-medium text-zinc-800 font-mono"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                    Max Due (Days)
                  </label>
                  <input
                    type="number"
                    name="maxDueDays"
                    value={formData.maxDueDays}
                    onChange={handleInputChange}
                    className="w-full px-3.5 py-2 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-colors font-medium text-zinc-800 font-mono"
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
                  name="address"
                  value={formData.address}
                  onChange={handleInputChange}
                  placeholder="e.g. 100 Main St"
                  className="w-full px-3.5 py-2 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-colors font-medium text-zinc-800"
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
                    name="state"
                    value={formData.state}
                    onChange={handleInputChange}
                    placeholder="e.g. Gujarat"
                    className="w-full px-3.5 py-2 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-colors font-medium text-zinc-800"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                    Pincode
                  </label>
                  <input
                    type="text"
                    name="pincode"
                    value={formData.pincode}
                    onChange={handleInputChange}
                    placeholder="e.g. 380009"
                    className="w-full px-3.5 py-2 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-colors font-medium text-zinc-800 font-mono"
                    required
                  />
                </div>
              </div>

              <div className="pt-4 flex space-x-3 justify-end">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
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
                  Submit Prospect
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
