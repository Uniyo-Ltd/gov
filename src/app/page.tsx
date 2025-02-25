'use client';

import LoadingSpinner from '@/components/LoadingSpinner';
import dynamic from 'next/dynamic';

// Dynamically import the D3TaxFlowGraph component to avoid SSR issues
const D3TaxFlowGraph = dynamic(() => import('@/components/D3TaxFlowGraph'), {
  ssr: false,
  loading: () => <LoadingSpinner />
});

export default function Home() {
  return (
    <main className="min-h-screen bg-background-dark text-white relative overflow-x-hidden">
      {/* Animated background gradient */}
      <div className="fixed inset-0 bg-gradient-to-br from-background-dark via-background-card to-background-dark opacity-40 animate-gradient" />
      <div className="fixed inset-0 bg-[url('/grid.svg')] bg-center [mask-image:radial-gradient(ellipse_at_center,white,transparent)] opacity-20" />
      
      <div className="relative max-w-[1440px] mx-auto px-3 sm:px-4">
        <h1 className="text-xl md:text-2xl font-bold py-4 text-transparent bg-clip-text bg-gradient-to-r from-neon-blue via-neon-purple to-neon-pink animate-pulse sticky top-0 z-10 backdrop-blur-sm">
          Seimo narių išlaidų skaidrumas
        </h1>
        
        <div className="grid grid-cols-1 gap-6">
          <div className="bg-glass-dark/30 backdrop-blur-md rounded-xl border border-glass-light/20 overflow-hidden h-[85vh]">
            <D3TaxFlowGraph />
          </div>
        </div>
      </div>
    </main>
  );
}
