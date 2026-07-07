'use client';

import React, { useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { FiLoader, FiKey } from 'react-icons/fi';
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
        <h3 className="text-lg font-bold text-zinc-950">Sign in to your account</h3>
        <p className="text-xs text-zinc-500 mt-1">Enter your enterprise credentials below.</p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 p-3 rounded-lg text-xs font-semibold">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1">
            Email Address
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
            className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-1 focus:ring-zinc-950 focus:border-zinc-950"
            required
          />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1">
            Password
          </label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-1 focus:ring-zinc-950 focus:border-zinc-950"
            required
          />
        </div>

        <button
          type="submit"
          disabled={loading || authLoading}
          className="w-full flex items-center justify-center px-4 py-2 text-sm font-semibold text-white bg-zinc-900 hover:bg-zinc-800 disabled:bg-zinc-400 rounded-lg shadow-sm transition-colors pt-2.5 pb-2.5"
        >
          {loading ? <FiLoader className="mr-2 h-4 w-4 animate-spin" /> : null}
          Sign In
        </button>
      </form>

      <div className="border-t border-zinc-200 pt-6">
        <div className="flex items-center space-x-1.5 text-xs font-bold uppercase tracking-wider text-zinc-400 mb-3">
          <FiKey />
          <span>Demo Credentials (Click to Autofill)</span>
        </div>
        <div className="grid grid-cols-1 gap-2 text-xs">
          <button
            onClick={() => fillCredentials('admin1@example.com', 'adminpassword')}
            className="flex items-center justify-between p-2.5 border border-zinc-200 hover:bg-zinc-50 rounded-lg transition-colors text-left font-medium text-zinc-700"
          >
            <span>Admin: Rajesh Patel</span>
            <span className="text-3xs bg-red-100 text-red-800 px-1.5 py-0.5 rounded font-bold">ADMIN</span>
          </button>
          <button
            onClick={() => fillCredentials('accountant1@example.com', 'accountantpassword')}
            className="flex items-center justify-between p-2.5 border border-zinc-200 hover:bg-zinc-50 rounded-lg transition-colors text-left font-medium text-zinc-700"
          >
            <span>Accountant: Nisha Sharma</span>
            <span className="text-3xs bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded font-bold">ACCOUNTANT</span>
          </button>
          <button
            onClick={() => fillCredentials('marketing1@example.com', 'marketingpassword')}
            className="flex items-center justify-between p-2.5 border border-zinc-200 hover:bg-zinc-50 rounded-lg transition-colors text-left font-medium text-zinc-700"
          >
            <span>Marketing: Priya Verma</span>
            <span className="text-3xs bg-blue-100 text-blue-800 px-1.5 py-0.5 rounded font-bold">MARKETING</span>
          </button>
        </div>
      </div>
      
      <div className="text-center pt-2 text-xs text-zinc-400">
        Need to register a new user?{' '}
        <Link href="/register" className="text-zinc-600 hover:underline font-semibold">
          Create Account
        </Link>
      </div>
    </div>
  );
}
