import { getServerUser } from '@/lib/auth';
import { redirect } from 'next/navigation';
import React from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getServerUser();

  // Primary Server-side security barrier
  if (!user || user.role !== 'ADMIN') {
    redirect('/login');
  }

  return (
    <ProtectedRoute allowedRoles={['ADMIN']}>
      {children}
    </ProtectedRoute>
  );
}
