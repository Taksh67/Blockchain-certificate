'use client';

import { ReactNode, useState, useEffect } from 'react';
import { WagmiProvider } from 'wagmi';
import { RainbowKitProvider } from '@rainbow-me/rainbowkit';
import { QueryClientProvider, QueryClient } from '@tanstack/react-query';
import { getWagmiConfig } from '@/lib/wagmi';
import '@rainbow-me/rainbowkit/styles.css';

// Create QueryClient once
const queryClient = new QueryClient();

export function Providers({ children }: { children: ReactNode }) {
  const [wagmiConfig, setWagmiConfig] = useState<ReturnType<typeof getWagmiConfig> | null>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    // Initialize wagmi config on client only
    const config = getWagmiConfig();
    setWagmiConfig(config);
    setIsReady(true);
  }, []);

  // Don't render children until provider is ready
  if (!isReady || !wagmiConfig) {
    return null;
  }

  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <RainbowKitProvider>
          {children}
        </RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}