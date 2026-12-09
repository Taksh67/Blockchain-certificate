'use client';

import { ConnectButton } from '@rainbow-me/rainbowkit';
import { useAccount } from 'wagmi';
import { useState, useEffect } from 'react';

export function DisconnectButton() {
  const { isConnected } = useAccount();
  const [isMounted, setIsMounted] = useState(false);
  
  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) return null;

  // Show circle icon only when wallet is connected
  const showCircleIcon = isConnected;

  return (
    <>
      <style>{`
        .wallet-button-wrapper svg:last-child {
          display: none !important;
        }
      `}</style>
      <div 
        className={`wallet-button-wrapper fixed top-4 right-4 ${showCircleIcon ? 'w-10 h-10 overflow-hidden rounded-full' : ''}`}
        style={showCircleIcon ? { display: 'flex', alignItems: 'center', justifyContent: 'center' } : undefined}
      >
        <ConnectButton 
          showBalance={false}
          chainStatus="none"
          accountStatus={showCircleIcon ? "avatar" : "full"}
          label={showCircleIcon ? "" : undefined}
        />
      </div>
    </>
  );
}
