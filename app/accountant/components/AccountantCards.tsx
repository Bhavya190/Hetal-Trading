'use client';

import React from 'react';
import { FiDollarSign, FiShoppingBag, FiTrendingUp } from 'react-icons/fi';

interface AccountantCardsProps {
  totalRevenue: number;
  salesCount: number;
  avgOrderValue: number;
  isLoading: boolean;
}

export default function AccountantCards({
  totalRevenue,
  salesCount,
  avgOrderValue,
  isLoading,
}: AccountantCardsProps) {
  const cards = [
    {
      name: 'Monthly Revenue',
      value: `$${totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      icon: FiDollarSign,
      color: 'text-emerald-600',
      bgColor: 'bg-emerald-50',
    },
    {
      name: 'Sales Transacted',
      value: salesCount,
      icon: FiShoppingBag,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
    },
    {
      name: 'Average Order Value',
      value: `$${avgOrderValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      icon: FiTrendingUp,
      color: 'text-violet-600',
      bgColor: 'bg-violet-50',
    },
  ];

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[1, 2, 3].map((i) => (
          <div key={i} className="bg-white p-6 rounded-xl border border-zinc-200 shadow-sm animate-pulse">
            <div className="flex justify-between items-center">
              <div className="h-4 bg-zinc-200 rounded w-24"></div>
              <div className="w-10 h-10 rounded-lg bg-zinc-200"></div>
            </div>
            <div className="mt-4 h-8 bg-zinc-200 rounded w-24"></div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.name}
            className="bg-white p-6 rounded-xl border border-zinc-200 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
          >
            <div className="flex justify-between items-center">
              <span className="text-sm font-semibold text-zinc-500">{card.name}</span>
              <div className={`p-2.5 rounded-lg ${card.bgColor} ${card.color}`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-4">
              <span className="text-3xl font-bold tracking-tight text-zinc-950">{card.value}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
