'use client';

import Link from 'next/link';
import { WalletButton } from './wallet-button';
import { useLayout } from '@/lib/layout-context';

export function Navigation() {
  const { isSidebarOpen, setIsSidebarOpen } = useLayout();

  return (
    <>
      {/* Top Bar with Logo and Controls */}
      <nav className="fixed top-0 left-0 right-0 h-16 z-50 bg-gradient-to-r from-blue-950 via-slate-900 to-transparent border-b border-blue-900 border-opacity-30 backdrop-blur-md">
        <div className="h-full px-6 flex items-center justify-between">
          {/* Left: Menu Toggle & Logo */}
          <div className="flex items-center gap-4">
            <button
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="p-2 rounded-lg bg-blue-700 bg-opacity-30 hover:bg-opacity-50 text-blue-300 transition text-xl"
              title={isSidebarOpen ? "Close sidebar" : "Open sidebar"}
            >
              {isSidebarOpen ? "−" : "+"}
            </button>
            <Link 
              href="/" 
              className="flex items-center gap-2 group"
            >
              <span className="hidden md:inline text-xl font-bold bg-gradient-to-r from-blue-400 via-cyan-400 to-blue-500 bg-clip-text text-transparent group-hover:from-cyan-300 group-hover:via-blue-300 group-hover:to-cyan-400 transition">
                CertNFT
              </span>
            </Link>
          </div>

          {/* Right: Wallet Button */}
          <div className="flex items-center gap-3">
            <WalletButton />
          </div>
        </div>
      </nav>

      {/* Left Sidebar */}
      <aside className={`fixed left-0 top-16 h-[calc(100vh-4rem)] w-64 bg-gradient-to-b from-blue-950 via-slate-900 to-blue-950 border-r border-blue-900 border-opacity-30 backdrop-blur-md transition-all duration-300 z-40 overflow-hidden ${
        isSidebarOpen ? "translate-x-0 shadow-lg shadow-blue-900/20" : "-translate-x-full"
      }`}>
        <div className="p-6 h-full overflow-y-auto">
          <nav className="space-y-3">
            {/* Home Link */}
            <Link
              href="/"
              className="flex items-center justify-center px-4 py-3 rounded-lg text-gray-300 hover:text-cyan-400 bg-blue-800 bg-opacity-20 hover:bg-opacity-40 border border-blue-700 border-opacity-30 hover:border-cyan-500 hover:border-opacity-50 font-semibold transition group relative"
            >
              <span>Home</span>
            </Link>

            {/* Issue Link */}
            <Link
              href="/issue"
              className="flex items-center justify-center px-4 py-3 rounded-lg text-gray-300 hover:text-blue-400 bg-blue-800 bg-opacity-20 hover:bg-opacity-40 border border-blue-700 border-opacity-30 hover:border-blue-500 hover:border-opacity-50 font-semibold transition group relative"
            >
              <span>Issue</span>
            </Link>

            {/* Verify Link */}
            <Link
              href="/verify"
              className="flex items-center justify-center px-4 py-3 rounded-lg text-gray-300 hover:text-green-400 bg-blue-800 bg-opacity-20 hover:bg-opacity-40 border border-blue-700 border-opacity-30 hover:border-green-500 hover:border-opacity-50 font-semibold transition group relative"
            >
              <span>Verify</span>
            </Link>

            {/* Profile Link */}
            <Link
              href="/profile"
              className="flex items-center justify-center px-4 py-3 rounded-lg text-gray-300 hover:text-purple-400 bg-blue-800 bg-opacity-20 hover:bg-opacity-40 border border-blue-700 border-opacity-30 hover:border-purple-500 hover:border-opacity-50 font-semibold transition group relative"
            >
              <span>Profile</span>
            </Link>
          </nav>
        </div>
      </aside>

      {/* Content Padding for Sidebar */}
      {isSidebarOpen && (
        <div className="fixed left-0 top-16 h-[calc(100vh-4rem)] w-64 pointer-events-none z-30"></div>
      )}
    </>
  );
}
