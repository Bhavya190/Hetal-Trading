'use client';

import React from 'react';
import { useAuth } from './AuthProvider';
import { FiLogOut, FiUser } from 'react-icons/fi';

interface DashboardShellProps {
  children: React.ReactNode;
  sidebarNav: React.ReactNode;
  title: string;
}

export default function DashboardShell({ children, sidebarNav, title }: DashboardShellProps) {
  const { user, logout } = useAuth();

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'ADMIN':
        return 'bg-red-50 text-red-700 border-red-200';
      case 'ACCOUNTANT':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'MARKETING':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      default:
        return 'bg-zinc-50 text-zinc-700 border-zinc-200';
    }
  };

  return (
    <div className="flex h-screen bg-zinc-50 font-sans">
      {/* Sidebar */}
      <aside className="w-64 bg-zinc-900 text-zinc-100 flex flex-col border-r border-zinc-800">
        <div className="p-6 border-b border-zinc-800">
          <h2 className="text-xl font-bold tracking-tight text-white flex items-center">
            <span className="text-blue-500 mr-2">♦</span> Raksha & Patel
          </h2>
          <p className="text-xs text-zinc-500 mt-1">Enterprise Hub</p>
        </div>
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {sidebarNav}
        </nav>
        <div className="p-4 border-t border-zinc-800 bg-zinc-950">
          <button
            onClick={logout}
            className="flex w-full items-center px-4 py-2 text-sm font-medium text-zinc-400 rounded-md hover:bg-zinc-800 hover:text-white transition-colors"
          >
            <FiLogOut className="mr-3 h-4 w-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="h-16 bg-white border-b border-zinc-200 flex items-center justify-between px-8 z-10">
          <div className="flex items-center space-x-3">
            <h1 className="text-lg font-semibold text-zinc-900">{title}</h1>
          </div>

          {/* User info */}
          <div className="flex items-center space-x-4">
            <div className="flex flex-col text-right">
              <span className="text-sm font-medium text-zinc-900">{user?.name}</span>
              <div className="flex items-center justify-end mt-0.5 space-x-1.5">
                <span className={`px-2 py-0.5 text-xs font-semibold rounded-full border ${getRoleBadgeColor(user?.role || '')}`}>
                  {user?.role}
                </span>
              </div>
            </div>
            {user ? (
              <div className="h-10 w-10 rounded-full bg-zinc-900 text-zinc-100 flex items-center justify-center font-semibold text-sm border border-zinc-700">
                {getInitials(user.name)}
              </div>
            ) : (
              <div className="h-10 w-10 rounded-full bg-zinc-200 flex items-center justify-center">
                <FiUser className="h-5 w-5 text-zinc-500" />
              </div>
            )}
          </div>
        </header>

        {/* Scrollable Content Body */}
        <main className="flex-1 overflow-y-auto p-8 bg-zinc-50">
          <div className="max-w-7xl mx-auto space-y-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
