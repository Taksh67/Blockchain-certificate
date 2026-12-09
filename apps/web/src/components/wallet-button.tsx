'use client';

import { ConnectButton } from '@rainbow-me/rainbowkit';
import { useAccount, useDisconnect } from 'wagmi';

export function WalletButton() {
  const { isConnected } = useAccount();
  const { disconnect } = useDisconnect();

  if (!isConnected) {
    return (
      <ConnectButton 
        showBalance={true}
        chainStatus="icon"
        accountStatus="avatar"
      />
    );
  }

  return (
    <div className="flex items-center gap-2">
      <ConnectButton 
        showBalance={true}
        chainStatus="icon"
        accountStatus="avatar"
      />
      <button
        onClick={() => disconnect()}
        className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white font-semibold transition flex items-center gap-2"
        title="Disconnect wallet"
      >
        <span className="hidden md:inline">Disconnect</span>
      </button>
    </div>
  );
}