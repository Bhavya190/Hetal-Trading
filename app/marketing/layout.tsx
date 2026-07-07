import { getServerUser } from '@/lib/auth';
import { redirect } from 'next/navigation';
import React from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';

export default async function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getServerUser();

  // Primary Server-side security barrier
  if (!user || user.role !== 'MARKETING') {
    redirect('/login');
  }

  return (
    <ProtectedRoute allowedRoles={['MARKETING']}>
      {children}
    </ProtectedRoute>
  );
}
