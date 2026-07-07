'use client';

import React, { useState, Suspense } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import DashboardShell from '@/components/DashboardShell';
import AdminCards from './components/AdminCards';
import { useSearchParams } from 'next/navigation';
import { 
  FiUserPlus, 
  FiCheckCircle, 
  FiXCircle, 
  FiLoader, 
  FiActivity, 
  FiUsers, 
  FiShoppingBag, 
  FiTruck 
} from 'react-icons/fi';

interface UserData {
  id: string;
  email: string;
  name: string;
  role: 'ADMIN' | 'ACCOUNTANT' | 'MARKETING';
  isActive: boolean;
  createdAt: string;
}

function AdminDashboard() {
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const activeTab = searchParams.get('tab') || 'users';

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'ACCOUNTANT',
  });
  const [formError, setFormError] = useState('');

  // Fetch KPI Stats
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: async () => {
      const res = await axios.get('/api/admin/stats');
      return res.data;
    },
  });

  // Fetch Users list
  const { data: users, isLoading: usersLoading } = useQuery<UserData[]>({
    queryKey: ['admin-users'],
    queryFn: async () => {
      const res = await axios.get('/api/admin/users');
      return res.data;
    },
  });

  // Create User Mutation
  const createUserMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const res = await axios.post('/api/admin/users', data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      setIsModalOpen(false);
      setFormData({ name: '', email: '', password: '', role: 'ACCOUNTANT' });
      setFormError('');
    },
    onError: (err: any) => {
      setFormError(err.response?.data?.error || 'Failed to create user');
    },
  });

  // Toggle user active status mutation
  const toggleUserMutation = useMutation({
    mutationFn: async ({ userId, isActive }: { userId: string; isActive: boolean }) => {
      const res = await axios.put('/api/admin/users', { userId, isActive });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
    },
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.password || !formData.role) {
      setFormError('All fields are required');
      return;
    }
    createUserMutation.mutate(formData);
  };

  const getTabTitle = () => {
    return activeTab === 'stats' ? 'System Statistics & Analytics' : 'User Security Directory';
  };

  return (
    <DashboardShell title={getTabTitle()}>
      {activeTab === 'users' && (
        <div className="space-y-8 animate-in fade-in duration-300">
          {/* Admin Stats Cards */}
          <AdminCards stats={stats} isLoading={statsLoading} />

          {/* User Directory Table Card */}
          <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-zinc-100 flex flex-wrap justify-between items-center gap-4 bg-zinc-50/20">
              <div>
                <h3 className="text-sm font-bold text-zinc-900 uppercase tracking-wider">Active System Operators</h3>
                <p className="text-xs text-zinc-400 mt-1">Manage system credentials, roles, and authorization states.</p>
              </div>
              <button
                onClick={() => setIsModalOpen(true)}
                className="flex items-center px-4 py-2 text-xs font-semibold text-white bg-zinc-900 hover:bg-zinc-800 rounded-xl shadow-sm hover:shadow transition-all cursor-pointer"
              >
                <FiUserPlus className="mr-1.5 h-4 w-4" /> Add Operator
              </button>
            </div>

            {usersLoading ? (
              <div className="p-12 text-center text-zinc-400">
                <FiLoader className="animate-spin h-6 w-6 mx-auto mb-2 text-indigo-500" />
                <span className="text-xs font-semibold text-zinc-500">Loading user registry...</span>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-zinc-100 text-left text-sm">
                  <thead className="bg-zinc-50/40 text-zinc-600 font-bold uppercase tracking-wider text-[10px] border-b border-zinc-100">
                    <tr>
                      <th className="px-6 py-4">Name</th>
                      <th className="px-6 py-4">Email Address</th>
                      <th className="px-6 py-4">Assigned Department / Role</th>
                      <th className="px-6 py-4">Status</th>
                      <th className="px-6 py-4">Authorized On</th>
                      <th className="px-6 py-4 text-right font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 bg-white text-zinc-700">
                    {users?.map((userItem) => (
                      <tr key={userItem.id} className="hover:bg-zinc-50/10 transition-colors">
                        <td className="px-6 py-4 font-bold text-zinc-900">{userItem.name}</td>
                        <td className="px-6 py-4 text-zinc-500 font-medium text-xs">{userItem.email}</td>
                        <td className="px-6 py-4">
                          <span
                            className={`inline-flex px-2 py-0.5 rounded-md text-[10px] font-bold uppercase border ${
                              userItem.role === 'ADMIN'
                                ? 'bg-rose-100 text-rose-800 border-rose-200'
                                : userItem.role === 'ACCOUNTANT'
                                ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                                : 'bg-indigo-100 text-indigo-800 border-indigo-200'
                            }`}
                          >
                            {userItem.role}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          {userItem.isActive ? (
                            <span className="inline-flex items-center text-xs font-semibold text-emerald-600">
                              <FiCheckCircle className="mr-1.5 h-3.5 w-3.5" /> Active
                            </span>
                          ) : (
                            <span className="inline-flex items-center text-xs font-semibold text-zinc-400">
                              <FiXCircle className="mr-1.5 h-3.5 w-3.5" /> Suspended
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-zinc-400 text-xs font-medium">
                          {new Date(userItem.createdAt).toLocaleDateString(undefined, {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                          })}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button
                            onClick={() =>
                              toggleUserMutation.mutate({
                                userId: userItem.id,
                                isActive: !userItem.isActive,
                              })
                            }
                            className={`text-xs font-bold underline hover:no-underline transition-colors cursor-pointer ${
                              userItem.isActive
                                ? 'text-rose-600 hover:text-rose-800'
                                : 'text-emerald-600 hover:text-emerald-800'
                            }`}
                          >
                            {userItem.isActive ? 'Suspend' : 'Reactivate'}
                          </button>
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

      {activeTab === 'stats' && (
        <div className="space-y-8 animate-in fade-in duration-300">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* System Resources Card */}
            <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-sm space-y-6">
              <div>
                <h3 className="text-sm font-bold text-zinc-900 uppercase tracking-wider">Platform Resources Breakdown</h3>
                <p className="text-xs text-zinc-400 mt-1">Database metrics and active registers counter.</p>
              </div>

              {statsLoading ? (
                <div className="p-12 text-center text-zinc-400">
                  <FiLoader className="animate-spin h-6 w-6 mx-auto mb-2 text-indigo-500" />
                  <span className="text-xs font-semibold text-zinc-500">Calculating telemetry...</span>
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-xs font-bold text-zinc-500 mb-1.5 uppercase">
                      <span>Users (System-wide)</span>
                      <span className="text-zinc-900">{stats?.users ?? 0}</span>
                    </div>
                    <div className="h-2 w-full bg-zinc-100 rounded-full overflow-hidden">
                      <div className="h-full bg-rose-500 rounded-full" style={{ width: `${Math.min(100, ((stats?.users ?? 0) / 10) * 100)}%` }}></div>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs font-bold text-zinc-500 mb-1.5 uppercase">
                      <span>Product Specifications</span>
                      <span className="text-zinc-900">{stats?.products ?? 0}</span>
                    </div>
                    <div className="h-2 w-full bg-zinc-100 rounded-full overflow-hidden">
                      <div className="h-full bg-amber-500 rounded-full" style={{ width: `${Math.min(100, ((stats?.products ?? 0) / 50) * 100)}%` }}></div>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs font-bold text-zinc-500 mb-1.5 uppercase">
                      <span>Customer & Lead Profiles</span>
                      <span className="text-zinc-900">{stats?.customers ?? 0}</span>
                    </div>
                    <div className="h-2 w-full bg-zinc-100 rounded-full overflow-hidden">
                      <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${Math.min(100, ((stats?.customers ?? 0) / 30) * 100)}%` }}></div>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs font-bold text-zinc-500 mb-1.5 uppercase">
                      <span>Sales Log Volume</span>
                      <span className="text-zinc-900">{stats?.sales ?? 0}</span>
                    </div>
                    <div className="h-2 w-full bg-zinc-100 rounded-full overflow-hidden">
                      <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${Math.min(100, ((stats?.sales ?? 0) / 100) * 100)}%` }}></div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Admin Console Card */}
            <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-sm space-y-6 flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-bold text-zinc-900 uppercase tracking-wider">Quick Actions Console</h3>
                <p className="text-xs text-zinc-400 mt-1">Direct triggers for system management parameters.</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <button
                  onClick={() => setIsModalOpen(true)}
                  className="flex flex-col items-center justify-center p-5 border border-zinc-200 hover:border-indigo-500 hover:bg-indigo-50/10 rounded-2xl transition-all space-y-2 group cursor-pointer"
                >
                  <FiUserPlus className="h-6 w-6 text-zinc-400 group-hover:text-indigo-600 transition-colors" />
                  <span className="text-xs font-bold text-zinc-700">Add User</span>
                </button>
                <div
                  className="flex flex-col items-center justify-center p-5 border border-zinc-200/60 bg-zinc-50/20 rounded-2xl space-y-2 select-none"
                >
                  <FiActivity className="h-6 w-6 text-zinc-400" />
                  <span className="text-xs font-bold text-zinc-400">Db Healthy</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal - Create User */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-zinc-950/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-zinc-100 shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-5 border-b border-zinc-100 flex justify-between items-center bg-zinc-50/50">
              <h4 className="text-sm font-bold text-zinc-900 uppercase tracking-wider">Add System Operator</h4>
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
                  Full Name
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="e.g. Rajesh Patel"
                  className="w-full px-3.5 py-2 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-colors font-medium text-zinc-800"
                  required
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  placeholder="e.g. rajesh@rakshapatel.com"
                  className="w-full px-3.5 py-2 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-colors font-medium text-zinc-800"
                  required
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                  Initial Password
                </label>
                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleInputChange}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-colors font-medium text-zinc-800"
                  required
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                  System Role
                </label>
                <select
                  name="role"
                  value={formData.role}
                  onChange={handleInputChange}
                  className="w-full px-3.5 py-2 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-colors font-semibold text-zinc-700"
                  required
                >
                  <option value="ADMIN">ADMIN (System Administrator)</option>
                  <option value="ACCOUNTANT">ACCOUNTANT (Sales & Revenue)</option>
                  <option value="MARKETING">MARKETING (Campaigns & Leads)</option>
                </select>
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
                  disabled={createUserMutation.isPending}
                  className="flex items-center px-4 py-2 bg-zinc-900 hover:bg-zinc-800 disabled:bg-zinc-300 text-white text-xs font-bold rounded-xl shadow transition-colors cursor-pointer"
                >
                  {createUserMutation.isPending && (
                    <FiLoader className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  Create Operator
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}

export default function AdminPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-zinc-50 flex items-center justify-center">
        <div className="flex flex-col items-center">
          <FiLoader className="h-8 w-8 text-indigo-600 animate-spin mb-2" />
          <span className="text-zinc-500 text-xs font-semibold uppercase tracking-wider">Loading Security Console...</span>
        </div>
      </div>
    }>
      <AdminDashboard />
    </Suspense>
  );
}
