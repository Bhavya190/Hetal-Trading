'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { FiGrid } from 'react-icons/fi';

export default function AccountantNav() {
  const pathname = usePathname();

  const navItems = [
    { name: 'Revenue Board', href: '/accountant', icon: FiGrid },
  ];

  return (
    <div className="space-y-1">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = pathname === item.href;
        return (
          <Link
            key={item.name}
            href={item.href}
            className={`flex items-center px-4 py-2.5 text-sm font-medium rounded-md transition-colors ${
              isActive
                ? 'bg-emerald-600 text-white'
                : 'text-zinc-400 hover:bg-zinc-800 hover:text-white'
            }`}
          >
            <Icon className="mr-3 h-5 w-5 flex-shrink-0" />
            {item.name}
          </Link>
        );
      })}
    </div>
  );
}
