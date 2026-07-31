'use client';

import React, { useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { FiLoader, FiKey, FiMail, FiLock } from 'react-icons/fi';
import Link from 'next/link';

export default function LoginPage() {
  const { login, isLoading: authLoading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please enter both email and password');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await login(email, password);
    } catch (err: any) {
      setError(err.message || 'Login failed. Please check your credentials.');
      setLoading(false);
    }
  };

  const fillCredentials = (e: string, p: string) => {
    setEmail(e);
    setPassword(p);
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-bold text-zinc-900 tracking-tight">Sign in to your account</h3>
        <p className="text-xs text-zinc-400 mt-1 font-medium">Enter your enterprise credentials below to proceed.</p>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-100 text-rose-800 p-3.5 rounded-xl text-xs font-semibold">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
            Email Address
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-400">
              <FiMail className="h-4 w-4" />
            </div>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full pl-10 pr-3.5 py-2 border border-zinc-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-colors font-medium text-zinc-800"
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
            Password
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-400">
              <FiLock className="h-4 w-4" />
            </div>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full pl-10 pr-3.5 py-2 border border-zinc-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-colors font-medium text-zinc-800"
              required
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading || authLoading}
          className="w-full flex items-center justify-center px-4 py-2.5 text-sm font-bold text-white bg-gradient-to-r from-zinc-900 to-zinc-800 hover:from-indigo-600 hover:to-violet-600 disabled:from-zinc-400 disabled:to-zinc-400 rounded-xl shadow-md transition-all duration-300 transform hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
        >
          {loading ? <FiLoader className="mr-2 h-4 w-4 animate-spin" /> : null}
          Sign In
        </button>
      </form>

      <div className="border-t border-zinc-100 pt-5">
        <div className="flex items-center space-x-1.5 text-[10px] font-bold uppercase tracking-widest text-zinc-400 mb-3">
          <FiKey className="h-3.5 w-3.5" />
          <span>Demo Accounts (Autofill)</span>
        </div>
        <div className="grid grid-cols-1 gap-2 text-xs">
          <button
            onClick={() => fillCredentials('admin1@example.com', 'adminpassword')}
            className="flex items-center justify-between p-2.5 border border-zinc-200 hover:border-rose-200 hover:bg-rose-50/20 rounded-xl transition-all text-left font-semibold text-zinc-700 cursor-pointer"
          >
            <span>Admin: Rajesh Patel</span>
            <span className="text-[9px] bg-rose-50 text-rose-800 border border-rose-100 px-2 py-0.5 rounded-md font-bold">ADMIN</span>
          </button>
          <button
            onClick={() => fillCredentials('accountant1@example.com', 'accountantpassword')}
            className="flex items-center justify-between p-2.5 border border-zinc-200 hover:border-emerald-200 hover:bg-emerald-50/20 rounded-xl transition-all text-left font-semibold text-zinc-700 cursor-pointer"
          >
            <span>Accountant: Nisha Sharma</span>
            <span className="text-[9px] bg-emerald-50 text-emerald-800 border border-emerald-100 px-2 py-0.5 rounded-md font-bold">ACCOUNTANT</span>
          </button>
          <button
            onClick={() => fillCredentials('marketing1@example.com', 'marketingpassword')}
            className="flex items-center justify-between p-2.5 border border-zinc-200 hover:border-indigo-200 hover:bg-indigo-50/20 rounded-xl transition-all text-left font-semibold text-zinc-700 cursor-pointer"
          >
            <span>Marketing: Priya Verma</span>
            <span className="text-[9px] bg-indigo-50 text-indigo-800 border border-indigo-100 px-2 py-0.5 rounded-md font-bold">MARKETING</span>
          </button>
        </div>
      </div>
      
      {/* <div className="text-center pt-2 text-xs text-zinc-400 font-medium">
        Need to register a new user?{' '}
        <Link href="/register" className="text-indigo-600 hover:text-indigo-700 hover:underline font-bold transition-colors">
          Create Account
        </Link>
      </div> */}
    </div>
  );
}
