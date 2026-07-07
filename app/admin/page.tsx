'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import DashboardShell from '@/components/DashboardShell';
import AdminNav from './components/AdminNav';
import AdminCards from './components/AdminCards';
import { FiUserPlus, FiCheckCircle, FiXCircle, FiLoader } from 'react-icons/fi';

interface UserData {
  id: string;
  email: string;
  name: string;
  role: 'ADMIN' | 'ACCOUNTANT' | 'MARKETING';
  isActive: boolean;
  createdAt: string;
}

export default function AdminPage() {
  const queryClient = useQueryClient();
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

  return (
    <DashboardShell sidebarNav={<AdminNav />} title="Admin Control Center">
      {/* Cards stats */}
      <AdminCards stats={stats} isLoading={statsLoading} />

      {/* Users table */}
      <div className="bg-white rounded-xl border border-zinc-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-zinc-200 flex justify-between items-center bg-zinc-50/50">
          <div>
            <h3 className="text-base font-semibold text-zinc-950">User Directory</h3>
            <p className="text-sm text-zinc-500 mt-1">Manage system access, active states, and departments.</p>
          </div>
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center px-4 py-2 text-sm font-semibold text-white bg-zinc-900 hover:bg-zinc-800 rounded-lg shadow-sm transition-colors"
          >
            <FiUserPlus className="mr-2 h-4 w-4" />
            Add User
          </button>
        </div>

        {usersLoading ? (
          <div className="p-12 flex justify-center items-center">
            <FiLoader className="h-8 w-8 text-zinc-400 animate-spin" />
            <span className="ml-3 text-zinc-500 font-medium">Loading user index...</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-zinc-200 text-left text-sm">
              <thead className="bg-zinc-50 text-zinc-500 font-medium uppercase tracking-wider text-xs">
                <tr>
                  <th className="px-6 py-4">Name</th>
                  <th className="px-6 py-4">Email</th>
                  <th className="px-6 py-4">Department / Role</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Created At</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 bg-white text-zinc-900">
                {users?.map((userItem) => (
                  <tr key={userItem.id} className="hover:bg-zinc-50/50 transition-colors">
                    <td className="px-6 py-4 font-semibold text-zinc-950">{userItem.name}</td>
                    <td className="px-6 py-4 text-zinc-500">{userItem.email}</td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                          userItem.role === 'ADMIN'
                            ? 'bg-red-50 text-red-700 border-red-100'
                            : userItem.role === 'ACCOUNTANT'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                            : 'bg-blue-50 text-blue-700 border-blue-100'
                        }`}
                      >
                        {userItem.role}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {userItem.isActive ? (
                        <span className="inline-flex items-center text-xs font-semibold text-emerald-700">
                          <FiCheckCircle className="mr-1.5 h-4 w-4" /> Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center text-xs font-semibold text-zinc-400">
                          <FiXCircle className="mr-1.5 h-4 w-4" /> Deactivated
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-zinc-500">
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
                        className={`text-xs font-semibold underline hover:no-underline transition-colors ${
                          userItem.isActive
                            ? 'text-red-600 hover:text-red-800'
                            : 'text-emerald-600 hover:text-emerald-800'
                        }`}
                      >
                        {userItem.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal - Create User */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-zinc-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-zinc-200 shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-6 border-b border-zinc-200 flex justify-between items-center bg-zinc-50">
              <h4 className="text-base font-bold text-zinc-950">Add New System User</h4>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-zinc-400 hover:text-zinc-500 text-lg font-semibold"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {formError && (
                <div className="bg-red-50 text-red-800 p-3 rounded-lg text-xs font-semibold border border-red-200">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="e.g. Ramesh Patel"
                  className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-900"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  placeholder="e.g. ramesh@rakshapatel.com"
                  className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-900"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                  Initial Password
                </label>
                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleInputChange}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-900"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                  System Role
                </label>
                <select
                  name="role"
                  value={formData.role}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-900"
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
                  className="px-4 py-2 border border-zinc-300 hover:bg-zinc-50 text-zinc-700 text-sm font-semibold rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createUserMutation.isPending}
                  className="flex items-center px-4 py-2 bg-zinc-900 hover:bg-zinc-800 disabled:bg-zinc-400 text-white text-sm font-semibold rounded-lg shadow-sm transition-colors"
                >
                  {createUserMutation.isPending && (
                    <FiLoader className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  Create User
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
