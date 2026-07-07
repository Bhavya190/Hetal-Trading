'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import DashboardShell from '@/components/DashboardShell';
import MarketingNav from './components/MarketingNav';
import MarketingCards from './components/MarketingCards';
import { FiPlus, FiLoader, FiMail, FiLayers, FiSend, FiCheckCircle } from 'react-icons/fi';

interface ClientData {
  id: number;
  name: string;
  mobileNumber: string;
  address: string;
  state: string;
  pincode: string;
  maxDueDays: number;
}

export default function MarketingPage() {
  const queryClient = useQueryClient();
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
      bg: 'border-emerald-200 bg-emerald-50/20',
      badge: 'bg-emerald-100 text-emerald-800',
    },
    {
      name: 'Enterprise Webinar Promo',
      status: 'Active',
      channel: 'Direct Calling List',
      reach: '2,500 target profiles',
      conversion: '4.8%',
      bg: 'border-blue-200 bg-blue-50/20',
      badge: 'bg-blue-100 text-blue-800',
    },
    {
      name: 'Q3 Product Launch Promo',
      status: 'Scheduled',
      channel: 'Multi-channel Ads',
      reach: '15,000 estimated',
      conversion: 'N/A',
      bg: 'border-zinc-200 bg-zinc-50/20',
      badge: 'bg-zinc-100 text-zinc-800',
    },
  ];

  return (
    <DashboardShell sidebarNav={<MarketingNav />} title="Marketing Portal & Leads">
      {/* Cards Stats */}
      <MarketingCards customerCount={clients?.length ?? 0} isLoading={clientsLoading} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 2 Cols: Leads List */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-zinc-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-zinc-200 bg-zinc-50/50">
            <h3 className="text-base font-semibold text-zinc-950">Lead Directory</h3>
            <p className="text-sm text-zinc-500 mt-1">Directory of acquired leads and enterprise prospects.</p>
          </div>

          {clientsLoading ? (
            <div className="p-12 flex justify-center items-center">
              <FiLoader className="h-8 w-8 text-zinc-400 animate-spin" />
              <span className="ml-3 text-zinc-500 font-medium">Loading leads...</span>
            </div>
          ) : clients?.length === 0 ? (
            <div className="p-12 text-center text-zinc-500">
              No leads currently registered in the database.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-zinc-200 text-left text-sm">
                <thead className="bg-zinc-50 text-zinc-500 font-medium uppercase tracking-wider text-xs">
                  <tr>
                    <th className="px-6 py-4">Client Name</th>
                    <th className="px-6 py-4">Mobile Number</th>
                    <th className="px-6 py-4">Billing Address</th>
                    <th className="px-6 py-4 text-right">Max Due Cycle</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 bg-white text-zinc-900">
                  {clients?.map((cust) => (
                    <tr key={cust.id} className="hover:bg-zinc-50/50 transition-colors">
                      <td className="px-6 py-4 font-bold text-zinc-950">{cust.name}</td>
                      <td className="px-6 py-4 text-zinc-600 font-medium">{cust.mobileNumber}</td>
                      <td className="px-6 py-4 text-zinc-500 text-xs">
                        <div>{cust.address}</div>
                        <div className="text-2xs text-zinc-400 mt-0.5">{cust.state} - {cust.pincode}</div>
                      </td>
                      <td className="px-6 py-4 text-right font-semibold text-zinc-900">
                        {cust.maxDueDays} Days
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right Col: Quick Create Form */}
        <div className="space-y-8">
          {/* Quick Create Form */}
          <div className="bg-white p-6 rounded-xl border border-zinc-200 shadow-sm">
            <h3 className="text-base font-semibold text-zinc-950 mb-1">Quick-Create Lead</h3>
            <p className="text-xs text-zinc-500 mb-4">Book a new prospect instantly into the system.</p>

            <form onSubmit={handleSubmit} className="space-y-4">
              {formError && (
                <div className="bg-red-50 text-red-800 p-3 rounded-lg text-xs font-semibold border border-red-200">
                  {formError}
                </div>
              )}
              {formSuccess && (
                <div className="bg-emerald-50 text-emerald-800 p-3 rounded-lg text-xs font-semibold border border-emerald-200 flex items-center">
                  <FiCheckCircle className="mr-1.5 h-4 w-4" />
                  {formSuccess}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1">
                  Lead / Client Name
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="e.g. Ramesh Patel"
                  className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-1 focus:ring-zinc-950 focus:border-zinc-950"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1">
                    Mobile Number
                  </label>
                  <input
                    type="text"
                    name="mobileNumber"
                    value={formData.mobileNumber}
                    onChange={handleInputChange}
                    placeholder="e.g. 9876543210"
                    className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-1 focus:ring-zinc-950 focus:border-zinc-950"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1">
                    Max Due (Days)
                  </label>
                  <input
                    type="number"
                    name="maxDueDays"
                    value={formData.maxDueDays}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-1 focus:ring-zinc-950 focus:border-zinc-950"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1">
                  Billing Address
                </label>
                <input
                  type="text"
                  name="address"
                  value={formData.address}
                  onChange={handleInputChange}
                  placeholder="e.g. 100 Main St"
                  className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-1 focus:ring-zinc-950 focus:border-zinc-950"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1">
                    State
                  </label>
                  <input
                    type="text"
                    name="state"
                    value={formData.state}
                    onChange={handleInputChange}
                    placeholder="e.g. Gujarat"
                    className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-1 focus:ring-zinc-950 focus:border-zinc-950"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1">
                    Pincode
                  </label>
                  <input
                    type="text"
                    name="pincode"
                    value={formData.pincode}
                    onChange={handleInputChange}
                    placeholder="e.g. 380009"
                    className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-1 focus:ring-zinc-950 focus:border-zinc-950"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={createClientMutation.isPending}
                className="w-full flex items-center justify-center px-4 py-2 text-sm font-semibold text-white bg-zinc-900 hover:bg-zinc-800 disabled:bg-zinc-400 rounded-lg shadow-sm transition-colors pt-2.5 pb-2.5"
              >
                {createClientMutation.isPending ? (
                  <FiLoader className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <FiSend className="mr-2 h-4 w-4" />
                )}
                Submit Lead
              </button>
            </form>
          </div>

          {/* Marketing Campaigns */}
          <div className="bg-white p-6 rounded-xl border border-zinc-200 shadow-sm space-y-4">
            <div>
              <h3 className="text-base font-semibold text-zinc-950">Outreach Campaigns</h3>
              <p className="text-xs text-zinc-500 mt-1">Status of scheduled outreach tracks.</p>
            </div>
            <div className="space-y-3">
              {campaigns.map((camp) => (
                <div
                  key={camp.name}
                  className={`p-4 border rounded-xl space-y-2 flex flex-col justify-between ${camp.bg}`}
                >
                  <div className="flex justify-between items-start">
                    <span className="font-semibold text-sm text-zinc-900">{camp.name}</span>
                    <span className={`px-2 py-0.5 text-2xs font-bold uppercase tracking-wider rounded ${camp.badge}`}>
                      {camp.status}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-2xs text-zinc-500 font-medium">
                    <span className="flex items-center">
                      <FiLayers className="mr-1" /> {camp.channel}
                    </span>
                    <span>{camp.reach}</span>
                  </div>
                  {camp.conversion !== 'N/A' && (
                    <div className="flex justify-between items-center text-2xs text-zinc-500 font-bold border-t border-zinc-200/50 pt-1.5 mt-0.5">
                      <span>Conv. Rate:</span>
                      <span className="text-zinc-900">{camp.conversion}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
