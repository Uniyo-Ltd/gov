'use client';

import LoadingSpinner from '@/components/LoadingSpinner';
import MPList from '@/components/MPList';
import SectorBreakdown from '@/components/SectorBreakdown';
import SpendingOverview from '@/components/SpendingOverview';
import { Suspense } from 'react';

export default function Home() {
  return (
    <main className="min-h-screen bg-background-dark text-white relative overflow-hidden">
      {/* Animated background gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-background-dark via-background-card to-background-dark opacity-40 animate-gradient" />
      <div className="absolute inset-0 bg-[url('/grid.svg')] bg-center [mask-image:radial-gradient(ellipse_at_center,white,transparent)] opacity-20" />
      
      <div className="relative max-w-[1618px] mx-auto px-3 sm:px-4 py-4">
        <h1 className="text-2xl md:text-3xl font-bold mb-4 text-transparent bg-clip-text bg-gradient-to-r from-neon-blue via-neon-purple to-neon-pink animate-pulse">
          Seimo narių išlaidų skaidrumas
        </h1>
        
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          {/* Overview Section - Golden ratio height */}
          <div className="lg:col-span-12 bg-glass-dark backdrop-blur-sm rounded-lg border border-glass-light 
                         shadow-[0_0_15px_rgba(0,240,255,0.1)] hover:shadow-[0_0_25px_rgba(0,240,255,0.2)] 
                         transition-all duration-500 h-[261.8px]">
            <Suspense fallback={<LoadingSpinner />}>
              <SpendingOverview />
            </Suspense>
          </div>
          
          {/* Sector Breakdown - Using golden ratio for width split */}
          <div className="lg:col-span-7 bg-glass-dark backdrop-blur-sm rounded-lg border border-glass-light 
                         shadow-[0_0_15px_rgba(138,43,226,0.1)] hover:shadow-[0_0_25px_rgba(138,43,226,0.2)]
                         transition-all duration-500 h-[423.6px]">
            <Suspense fallback={<LoadingSpinner />}>
              <SectorBreakdown />
            </Suspense>
          </div>
          
          {/* MP List */}
          <div className="lg:col-span-5 bg-glass-dark backdrop-blur-sm rounded-lg border border-glass-light 
                         shadow-[0_0_15px_rgba(255,16,240,0.1)] hover:shadow-[0_0_25px_rgba(255,16,240,0.2)]
                         transition-all duration-500 h-[423.6px] overflow-y-auto
                         scrollbar-thin scrollbar-thumb-neon-purple/20 scrollbar-track-transparent">
            <Suspense fallback={<LoadingSpinner />}>
              <MPList />
            </Suspense>
          </div>
        </div>
      </div>
    </main>
  );
}
