'use client';

import { Navbar } from '@/components/navbar';
import TopoField from '@/components/ui/topo-field';

export function LayoutClient({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#07090e] text-white relative flex flex-col">
      {/* Animated Topographic Background */}
      <div className="fixed inset-0 pointer-events-none z-0 opacity-35">
        <TopoField mode="dark" speed={0.8} density={1.2} />
      </div>

      {/* Top Navigation Bar with NavigationMenu */}
      <Navbar />

      {/* Main Content Area */}
      <main className="flex-1 w-full relative z-10">
        {children}
      </main>
    </div>
  );
}
