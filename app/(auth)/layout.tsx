'use client';

import React, { useEffect, useState } from 'react';

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) {
    return (
      <div suppressHydrationWarning className="min-h-screen bg-gradient-to-tr from-zinc-50 via-zinc-50 to-indigo-50/40 flex flex-col justify-center py-12 sm:px-6 lg:px-8 font-sans relative overflow-hidden">
        <div className="sm:mx-auto sm:w-full sm:max-w-md text-center z-10">
          <div className="flex items-center justify-center space-x-2.5">
            <img src="/LOGO-1.jpeg" alt="Logo" className="h-11 w-11 rounded-xl shadow-md object-cover" />
            <div className="flex flex-col text-left">
              <span className="text-xl font-black tracking-tight text-zinc-900 leading-none">
                Patel Home Decor
              </span>
              <span className="text-xs font-bold text-indigo-600 tracking-widest uppercase mt-0.5">
                Curtain Sofa Fabrics
              </span>
            </div>
          </div>
          <p className="mt-4 text-xs font-semibold text-zinc-400 uppercase tracking-widest">
            Secure Identity Gateway
          </p>
        </div>
        <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md z-10 px-4">
          <div className="bg-white/80 backdrop-blur-md py-8 px-6 border border-zinc-200/80 shadow-xl shadow-zinc-200/30 rounded-3xl sm:px-10">
            {children}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div suppressHydrationWarning className="min-h-screen bg-gradient-to-tr from-zinc-50 via-zinc-50 to-indigo-50/40 flex flex-col justify-center py-12 sm:px-6 lg:px-8 font-sans relative overflow-hidden">
      <div className="absolute bottom-0 right-1/4 w-[400px] h-[400px] rounded-full bg-violet-200/20 blur-3xl -z-10 animate-pulse duration-[6000ms]" />

      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center z-10">
        <div className="flex items-center justify-center space-x-2.5">
          <img src="/LOGO-1.jpeg" alt="Logo" className="h-11 w-11 rounded-xl shadow-md object-cover" />
          <div className="flex flex-col text-left">
            <span className="text-xl font-black tracking-tight text-zinc-900 leading-none">
              Patel Home Decor
            </span>
            <span className="text-xs font-bold text-indigo-600 tracking-widest uppercase mt-0.5">
              Curtain Sofa Fabrics
            </span>
          </div>
        </div>
        <p className="mt-4 text-xs font-semibold text-zinc-400 uppercase tracking-widest">
          Secure Identity Gateway
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md z-10 px-4">
        <div className="bg-white/80 backdrop-blur-md py-8 px-6 border border-zinc-200/80 shadow-xl shadow-zinc-200/30 rounded-3xl sm:px-10">
          {children}
        </div>
      </div>
    </div>
  );
}

