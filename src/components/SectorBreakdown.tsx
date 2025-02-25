'use client';

import { getTransactions, initDB } from '@/lib/db';
import type { Transaction } from '@/lib/types';
import {
    ArcElement,
    Chart as ChartJS,
    Legend,
    Tooltip
} from 'chart.js';
import { useEffect, useState } from 'react';
import { Doughnut } from 'react-chartjs-2';
import LoadingSpinner from './LoadingSpinner';

ChartJS.register(ArcElement, Tooltip, Legend);

export default function SectorBreakdown() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [selectedSector, setSelectedSector] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        await initDB();
        const transactions = await getTransactions();
        setTransactions(transactions);
        if (transactions.length > 0) {
          setSelectedSector(transactions[0].sector);
        }
      } catch (error) {
        console.error('Failed to load transactions:', error);
        setError('Failed to load data. Please try again later.');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  // Get unique sectors
  const sectors = Array.from(new Set(transactions.map(t => t.sector)));

  // Calculate spending by subcategory for selected sector
  const spendingBySubcategory = transactions
    .filter(t => t.sector === selectedSector)
    .reduce((acc, t) => {
      acc[t.subcategory] = (acc[t.subcategory] || 0) + t.amount;
      return acc;
    }, {} as Record<string, number>);

  const chartData = {
    labels: Object.keys(spendingBySubcategory),
    datasets: [
      {
        data: Object.values(spendingBySubcategory),
        backgroundColor: [
          'rgba(255, 99, 132, 0.5)',
          'rgba(54, 162, 235, 0.5)',
          'rgba(255, 206, 86, 0.5)',
          'rgba(75, 192, 192, 0.5)',
          'rgba(153, 102, 255, 0.5)',
        ],
        borderColor: [
          'rgba(255, 99, 132, 1)',
          'rgba(54, 162, 235, 1)',
          'rgba(255, 206, 86, 1)',
          'rgba(75, 192, 192, 1)',
          'rgba(153, 102, 255, 1)',
        ],
        borderWidth: 1,
      },
    ],
  };

  const options = {
    responsive: true,
    plugins: {
      legend: {
        position: 'right' as const,
      },
      title: {
        display: true,
        text: `${selectedSector} - Išlaidos pagal subkategoriją`,
      },
    },
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  if (error) {
    return (
      <div className="p-6 text-center">
        <p className="text-red-600">{error}</p>
      </div>
    );
  }

  if (transactions.length === 0) {
    return (
      <div className="p-6 text-center">
        <p className="text-gray-500">No transactions found.</p>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold text-gray-900">
          Išlaidos pagal subkategoriją
        </h2>
        <select
          value={selectedSector}
          onChange={(e) => setSelectedSector(e.target.value)}
          className="rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
        >
          {sectors.map(sector => (
            <option key={sector} value={sector}>
              {sector}
            </option>
          ))}
        </select>
      </div>
      <div className="h-[400px]">
        <Doughnut data={chartData} options={options} />
      </div>
    </div>
  );
} 