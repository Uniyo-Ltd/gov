'use client';

import { getMPs, getTransactions, initDB } from '@/lib/db';
import type { MP, Transaction } from '@/lib/types';
import Image from 'next/image';
import { useEffect, useState } from 'react';
import LoadingSpinner from './LoadingSpinner';

export default function MPList() {
  const [mps, setMPs] = useState<MP[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        await initDB();
        const [mpsData, transactionsData] = await Promise.all([
          getMPs(),
          getTransactions()
        ]);
        setMPs(mpsData);
        setTransactions(transactionsData);
      } catch (error) {
        console.error('Failed to load data:', error);
        setError('Failed to load data. Please try again later.');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  // Calculate total spending per MP
  const spendingByMP = transactions.reduce((acc, t) => {
    const mp = mps.find(mp => mp.name === t.mp_name);
    if (mp) {
      acc[mp.id] = (acc[mp.id] || 0) + t.amount;
    }
    return acc;
  }, {} as Record<number, number>);

  // Sort MPs by total spending
  const sortedMPs = [...mps].sort((a, b) => 
    (spendingByMP[b.id] || 0) - (spendingByMP[a.id] || 0)
  );

  if (loading) {
    return <LoadingSpinner />;
  }

  if (error) {
    return (
      <div className="p-4 text-center">
        <p className="text-red-600 text-sm">{error}</p>
      </div>
    );
  }

  if (mps.length === 0) {
    return (
      <div className="p-4 text-center">
        <p className="text-gray-500 text-sm">No MPs found.</p>
      </div>
    );
  }

  return (
    <div className="p-3">
      <h2 className="text-base font-semibold text-white mb-2.5 bg-clip-text bg-gradient-to-r from-neon-green to-neon-blue">
        Seimo narių išlaidos
      </h2>
      <div className="space-y-[6.18px]">
        {sortedMPs.map(mp => (
          <div
            key={mp.id}
            className="flex items-center gap-2 p-1.5 bg-glass-dark/50 backdrop-blur-md rounded-[6.18px]
                     border border-glass-light/30 hover:border-neon-blue/50 
                     transition-all duration-300 ease-in-out transform hover:scale-[1.0168]
                     hover:shadow-[0_0_10px_rgba(0,240,255,0.15)] group"
          >
            <div className="relative w-6 h-6 rounded-full overflow-hidden
                          ring-[0.5px] ring-neon-blue/20 group-hover:ring-neon-blue/40 
                          transition-all duration-300 shadow-inner">
              <Image
                src={mp.photo_url}
                alt={mp.name}
                fill
                className="rounded-full object-cover transform group-hover:scale-[1.0168]"
                sizes="24px"
              />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[11px] leading-tight font-medium text-white/90 group-hover:text-neon-blue 
                          transition-colors duration-300 truncate tracking-tight">
                {mp.name}
              </p>
              <p className="text-[10px] leading-tight text-white/50 group-hover:text-white/70 
                          transition-colors duration-300 truncate tracking-tight">
                {mp.committee}
              </p>
            </div>
            <div className="flex-shrink-0 pl-1.5">
              <p className="text-[11px] tabular-nums font-medium text-neon-green/90 group-hover:text-neon-green 
                          transition-colors duration-300 tracking-tight">
                {new Intl.NumberFormat('lt-LT', {
                  style: 'currency',
                  currency: 'EUR',
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 0
                }).format(spendingByMP[mp.id] || 0)}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
} 