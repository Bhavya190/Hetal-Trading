'use client';

import React from 'react';
import Link from 'next/link';
import { FiLock, FiArrowLeft } from 'react-icons/fi';

export default function RegisterPage() {
  return (
    <div className="space-y-6 text-center">
      <div className="mx-auto w-12 h-12 rounded-2xl bg-zinc-100 border border-zinc-200 flex items-center justify-center text-zinc-700">
        <FiLock className="h-5 w-5" />
      </div>

      <div>
        <h3 className="text-lg font-bold text-zinc-900 tracking-tight">
          Registration Disabled
        </h3>
        <p className="text-xs text-zinc-500 mt-1.5 font-medium leading-relaxed">
          Public account registration is disabled for Hetal Trading Co. Only an
          administrator can create new Admin or Accountant accounts from the
          Admin Console.
        </p>
      </div>

      <Link
        href="/login"
        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-bold text-white bg-gradient-to-r from-[#0B2747] to-[#133B6B] hover:from-[#1BA8E6] hover:to-[#0B2747] rounded-xl shadow-md shadow-[#0B2747]/20 transition-all duration-300"
      >
        <FiArrowLeft className="h-4 w-4" />
        <span>Back to Sign In</span>
      </Link>
    </div>
  );
}
