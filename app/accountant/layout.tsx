import { getServerUser } from '@/lib/auth';
import { redirect } from 'next/navigation';
import React from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';

export default async function AccountantLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getServerUser();

  // Primary Server-side security barrier
  if (!user || user.role !== 'ACCOUNTANT') {
    redirect('/login');
  }

  return (
    <ProtectedRoute allowedRoles={['ACCOUNTANT']}>
      {children}
    </ProtectedRoute>
  );
}
