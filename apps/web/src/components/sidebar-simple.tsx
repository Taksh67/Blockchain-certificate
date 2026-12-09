'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function Sidebar() {
  const pathname = usePathname();

  const isActive = (path: string) => {
    return pathname === path;
  };

  return (
    <aside className="fixed left-0 top-0 w-64 h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 border-r border-slate-700 flex flex-col z-40 backdrop-blur">
      {/* Logo Section */}
      <div className="p-6 border-b border-slate-700 bg-gradient-to-r from-blue-600/20 to-purple-600/20">
        <Link href="/" className="text-xl font-bold text-white hover:text-blue-400 transition">
          <p className="text-white font-bold">CertNFT</p>
          <p className="text-xs text-slate-400 mt-1">Verification</p>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-6 space-y-2 flex flex-col">
        <Link 
          href="/" 
          className={`block px-4 py-3 rounded-lg transition ${
            isActive('/') 
              ? 'bg-blue-600/30 text-blue-300 border border-blue-500/50' 
              : 'text-slate-300 hover:bg-slate-700/50 hover:text-white'
          }`}
        >
          <span className="font-medium">Home</span>
        </Link>

        <Link 
          href="/issue" 
          className={`block px-4 py-3 rounded-lg transition ${
            isActive('/issue') 
              ? 'bg-blue-600/30 text-blue-300 border border-blue-500/50' 
              : 'text-slate-300 hover:bg-slate-700/50 hover:text-white'
          }`}
        >
          <span className="font-medium">Issue</span>
        </Link>

        <Link 
          href="/verify" 
          className={`block px-4 py-3 rounded-lg transition ${
            isActive('/verify') 
              ? 'bg-green-600/30 text-green-300 border border-green-500/50' 
              : 'text-slate-300 hover:bg-slate-700/50 hover:text-white'
          }`}
        >
          <span className="font-medium">Verify</span>
        </Link>

        <Link 
          href="/profile" 
          className={`block px-4 py-3 rounded-lg transition ${
            isActive('/profile') 
              ? 'bg-purple-600/30 text-purple-300 border border-purple-500/50' 
              : 'text-slate-300 hover:bg-slate-700/50 hover:text-white'
          }`}
        >
          <span className="font-medium">Profile</span>
        </Link>

        <Link 
          href="/admin" 
          className={`block px-4 py-3 rounded-lg transition ${
            isActive('/admin') 
              ? 'bg-amber-600/30 text-amber-300 border border-amber-500/50' 
              : 'text-slate-300 hover:bg-slate-700/50 hover:text-white'
          }`}
        >
          <span className="font-medium">Admin & Roles</span>
        </Link>
      </nav>
    </aside>
  );
}
