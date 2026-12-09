'use client';

import { ReactNode } from 'react';
import { useLayout } from '@/lib/layout-context';

export function MainContent({ children }: { children: ReactNode }) {
  const { isSidebarOpen } = useLayout();

  return (
    <main className={`pt-16 transition-all duration-300 ${
      isSidebarOpen ? 'ml-64' : 'ml-0'
    }`}>
      {children}
    </main>
  );
}
