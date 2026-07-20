'use client';

import React, { useEffect, useState } from 'react';
import { useAuth } from './AuthProvider';
import { useRouter } from 'next/navigation';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: ('ADMIN' | 'ACCOUNTANT' | 'MARKETING')[];
}

export default function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (isMounted && !isLoading) {
      if (!user) {
        router.push('/login');
      } else if (allowedRoles && !allowedRoles.includes(user.role)) {
        if (user.role === 'ADMIN') {
          router.push('/admin');
        } else if (user.role === 'ACCOUNTANT') {
          router.push('/accountant');
        } else if (user.role === 'MARKETING') {
          router.push('/marketing');
        }
      }
    }
  }, [user, isLoading, router, allowedRoles, isMounted]);

  // Return null on initial SSR & first hydration pass to guarantee 100% hydration matching
  if (!isMounted) {
    return null;
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50" suppressHydrationWarning>
        <div className="flex flex-col items-center space-y-4" suppressHydrationWarning>
          <div className="w-10 h-10 border-4 border-zinc-200 border-t-zinc-800 rounded-full animate-spin" suppressHydrationWarning></div>
          <p className="text-zinc-500 text-sm font-medium animate-pulse" suppressHydrationWarning>Loading secure session...</p>
        </div>
      </div>
    );
  }

  if (!user || (allowedRoles && !allowedRoles.includes(user.role))) {
    return null;
  }

  return <div suppressHydrationWarning>{children}</div>;
}
