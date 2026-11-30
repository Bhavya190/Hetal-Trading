import React from 'react';

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div suppressHydrationWarning className="min-h-screen bg-gradient-to-tr from-zinc-50 via-zinc-50 to-indigo-50/40 flex flex-col justify-center py-12 pb-36 sm:py-16 sm:pb-36 px-4 sm:px-6 lg:px-8 font-sans relative overflow-y-auto before:absolute before:bottom-0 before:right-1/4 before:w-[400px] before:h-[400px] before:rounded-full before:bg-violet-200/20 before:blur-3xl before:-z-10 before:animate-pulse">

      <div suppressHydrationWarning className="sm:mx-auto sm:w-full sm:max-w-md text-center z-10">
        <div className="flex items-center justify-center space-x-2.5">
          <img src="/LOGO-1.jpeg" alt="Logo" className="h-11 w-11 rounded-xl shadow-md object-cover" />
          <div className="flex flex-col text-left">
            <span className="text-xl font-black tracking-tight text-zinc-900 leading-none">
              Hetal Trading Co.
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

      <div suppressHydrationWarning className="mt-8 sm:mx-auto sm:w-full sm:max-w-md z-10">
        <div className="bg-white/80 backdrop-blur-md py-8 px-6 border border-zinc-200/80 shadow-xl shadow-zinc-200/30 rounded-3xl sm:px-10 mb-6">
          {children}
        </div>
      </div>
    </div>
  );
}


