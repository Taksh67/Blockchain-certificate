'use client';

import { http, cookieStorage, createStorage } from 'wagmi';
import { getDefaultConfig } from '@rainbow-me/rainbowkit';
import { arbitrumSepolia, arbitrum, sepolia, mainnet, localhost } from 'viem/chains';

const projectId = process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || '';

const chains = [arbitrumSepolia, sepolia, arbitrum, mainnet, localhost] as const;

// Create config only once - lazy initialization
let wagmiConfigInstance: ReturnType<typeof getDefaultConfig> | null = null;
let initialized = false;

function initializeWagmiConfig(): ReturnType<typeof getDefaultConfig> | null {
  if (typeof window === 'undefined') {
    return null;
  }
  
  if (!initialized && !wagmiConfigInstance) {
    initialized = true;
    wagmiConfigInstance = getDefaultConfig({
      appName: 'CertNFT',
      projectId,
      chains,
      ssr: false,
      transports: {
        [arbitrumSepolia.id]: http('https://sepolia-rollup.arbitrum.io/rpc'),
        [sepolia.id]: http('https://rpc.sepolia.org'),
        [arbitrum.id]: http('https://arb1.arbitrum.io/rpc'),
        [mainnet.id]: http('https://eth.publicrpc.com'),
        [localhost.id]: http('http://127.0.0.1:8545'),
      },
      storage: createStorage({
        storage: cookieStorage,
      }),
    });
  }
  return wagmiConfigInstance;
}

export function getWagmiConfig(): ReturnType<typeof getDefaultConfig> | null {
  return initializeWagmiConfig();
}

declare module 'wagmi' {
  interface Register {
    config: ReturnType<typeof initializeWagmiConfig>;
  }
}