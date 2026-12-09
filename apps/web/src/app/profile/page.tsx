'use client';

import { useAccount } from 'wagmi';
import { useEffect, useState } from 'react';

export default function ProfilePage() {
  const { address, isConnected, isConnecting } = useAccount();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  if (!isConnected) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-8">
        <div className="bg-gradient-to-b from-orange-900/20 to-red-900/20 border border-orange-500/30 rounded-lg p-8 text-center">
          <h1 className="text-3xl font-bold mb-4">My Profile</h1>
          <p className="text-gray-400 mb-6">Connect your wallet to view your profile</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="bg-gradient-to-b from-blue-900/20 to-purple-900/20 border border-purple-500/30 rounded-lg p-8">
        <h1 className="text-3xl font-bold mb-8">My Profile</h1>

        <div className="space-y-6">
          {/* Wallet Address */}
          <div>
            <label className="block text-sm font-semibold text-gray-300 mb-2">
              Wallet Address
            </label>
            <div className="bg-black/40 border border-purple-500/30 rounded-lg p-4 break-all font-mono text-sm">
              {address}
            </div>
          </div>

          {/* Copy Address Button */}
          <button
            onClick={() => {
              navigator.clipboard.writeText(address!);
              alert('Address copied to clipboard!');
            }}
            className="w-full px-4 py-3 rounded-lg bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-semibold transition flex items-center justify-center gap-2"
          >
            <span>📋</span>
            Copy Address
          </button>

          {/* QR Code Placeholder */}
          <div className="mt-8 text-center">
            <p className="text-sm text-gray-400 mb-4">Share your wallet address</p>
            <div className="bg-black/40 border border-purple-500/30 rounded-lg p-6 flex items-center justify-center min-h-[256px]">
              <div className="text-gray-500">
                <div className="text-4xl mb-2">📱</div>
                <p className="text-sm">Station for QR code</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
