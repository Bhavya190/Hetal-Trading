import React from 'react';

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div suppressHydrationWarning className="min-h-screen bg-gradient-to-br from-[#F4F8FC] via-white to-[#E6F5FC] flex flex-col justify-center py-12 pb-36 sm:py-16 sm:pb-36 px-4 sm:px-6 lg:px-8 font-sans relative overflow-y-auto before:absolute before:bottom-0 before:right-1/4 before:w-[400px] before:h-[400px] before:rounded-full before:bg-[#EF9322]/10 before:blur-3xl before:-z-10 before:animate-pulse">

      <div suppressHydrationWarning className="sm:mx-auto sm:w-full sm:max-w-md text-center z-10">
        <div className="flex items-center justify-center space-x-2.5">
          <img src="/logo-icon.png" alt="Hetal Trading Co. Logo" className="h-11 w-11 rounded-xl shadow-md object-contain bg-white border border-[#1BA8E6]/30 p-0.5" />
          <div className="flex flex-col text-left">
            <span className="text-xl font-black tracking-tight text-[#0B2747] leading-none">
              Hetal Trading Co.
            </span>
            <span className="text-xs font-bold text-[#1BA8E6] tracking-widest uppercase mt-0.5">
              Paints <span className="text-[#EF9322]">•</span> Water Tanks <span className="text-[#EF9322]">•</span> Hardware
            </span>
          </div>
        </div>
        <p className="mt-4 text-xs font-semibold text-[#0B2747]/55 uppercase tracking-widest">
          Secure Identity Gateway
        </p>
      </div>

      <div suppressHydrationWarning className="mt-8 sm:mx-auto sm:w-full sm:max-w-md z-10">
        <div className="bg-white/95 backdrop-blur-md py-8 px-6 border border-[#0B2747]/10 shadow-xl shadow-[#0B2747]/10 rounded-3xl sm:px-10 mb-6 relative overflow-hidden">
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-[#0B2747] via-[#1BA8E6] to-[#EF9322]" />
          {children}
        </div>
        <footer className="flex flex-col items-center justify-center gap-1.5 text-xs text-[#0B2747]/60 font-medium pt-2">
          <div className="flex items-center gap-2">
            <img src="/logo-icon.png" alt="HT" className="h-4 w-4 rounded object-contain bg-white border border-[#1BA8E6]/30" />
            <span>Hetal Trading Co. &bull; Paints &bull; Water Tanks &bull; Hardware</span>
          </div>
          <div className="text-[11px] text-[#0B2747]/65">
            Designed and Developed By:{' '}
            <a
              href="https://infiniteroom.in/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-[#0B2747] hover:text-[#1BA8E6] underline decoration-[#1BA8E6]/50 underline-offset-2 transition-colors"
            >
              Infinite Room
            </a>
          </div>
        </footer>
      </div>
    </div>
  );
}


