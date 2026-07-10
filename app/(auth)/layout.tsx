import React from 'react';

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-gradient-to-tr from-zinc-55 via-zinc-50 to-indigo-50/40 flex flex-col justify-center py-12 sm:px-6 lg:px-8 font-sans relative overflow-hidden">
      {/* Decorative background glows */}
      <div className="absolute top-0 left-1/4 w-[400px] h-[400px] rounded-full bg-indigo-200/20 blur-3xl -z-10 animate-pulse duration-[8000ms]" />
      <div className="absolute bottom-0 right-1/4 w-[400px] h-[400px] rounded-full bg-violet-200/20 blur-3xl -z-10 animate-pulse duration-[6000ms]" />

      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center z-10">
        <div className="flex items-center justify-center space-x-2.5">
          <span className="flex items-center justify-center h-11 w-11 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-600 text-white font-bold text-xl shadow-md shadow-indigo-500/20">
            ♦
          </span>
          <div className="flex flex-col text-left">
            <span className="text-xl font-black tracking-tight text-zinc-900 leading-none">
              PHD curtain sofa Fabrics
            </span>
            <span className="text-xs font-bold text-indigo-600 tracking-widest uppercase mt-0.5">
              Enterprise Hub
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
