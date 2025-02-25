'use client';

import { getTransactions, initDB } from '@/lib/db';
import type { Transaction } from '@/lib/types';
import {
    BarElement,
    CategoryScale,
    Chart as ChartJS,
    Legend,
    LinearScale,
    Title,
    Tooltip
} from 'chart.js';
import { useEffect, useState } from 'react';
import { Bar } from 'react-chartjs-2';
import LoadingSpinner from './LoadingSpinner';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

export default function SpendingOverview() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        await initDB();
        const transactions = await getTransactions();
        setTransactions(transactions);
      } catch (error) {
        console.error('Failed to load transactions:', error);
        setError('Failed to load data. Please try again later.');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  // Calculate total spending by sector
  const spendingBySector = transactions.reduce((acc, t) => {
    acc[t.sector] = (acc[t.sector] || 0) + t.amount;
    return acc;
  }, {} as Record<string, number>);

  const chartData = {
    labels: Object.keys(spendingBySector),
    datasets: [
      {
        label: 'Bendros išlaidos (EUR)',
        data: Object.values(spendingBySector),
        backgroundColor: [
          'rgba(255, 16, 240, 0.3)',  // neon pink
          'rgba(0, 240, 255, 0.3)',   // neon blue
          'rgba(138, 43, 226, 0.3)',  // neon purple
          'rgba(15, 255, 80, 0.3)',   // neon green
          'rgba(255, 227, 2, 0.3)',   // neon yellow
          'rgba(255, 95, 31, 0.3)',   // neon orange
        ],
        borderColor: [
          'rgba(255, 16, 240, 0.8)',  // neon pink
          'rgba(0, 240, 255, 0.8)',   // neon blue
          'rgba(138, 43, 226, 0.8)',  // neon purple
          'rgba(15, 255, 80, 0.8)',   // neon green
          'rgba(255, 227, 2, 0.8)',   // neon yellow
          'rgba(255, 95, 31, 0.8)',   // neon orange
        ],
        borderWidth: 1.618, // Golden ratio
        borderRadius: 3.14, // Pi
        hoverBorderWidth: 2.618, // Golden ratio squared
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'right' as const,
        align: 'center' as const,
        labels: {
          boxWidth: 8,
          padding: 6.18, // Golden ratio based padding
          color: 'rgba(255, 255, 255, 0.7)',
          font: {
            size: 10,
            family: 'var(--font-inter)',
          },
          filter: (item: any) => item.text.length > 0,
          usePointStyle: true,
          pointStyle: 'circle',
        },
      },
      title: {
        display: true,
        text: 'Išlaidos pagal sektorių',
        color: 'rgba(255, 255, 255, 0.9)',
        font: {
          size: 13,
          weight: '500',
          family: 'var(--font-inter)',
        },
        padding: {
          top: 6.18,
          bottom: 6.18
        }
      },
      tooltip: {
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        titleFont: {
          size: 11,
          family: 'var(--font-inter)',
        },
        bodyFont: {
          size: 10,
          family: 'var(--font-inter)',
        },
        padding: 6.18,
        cornerRadius: 3.14,
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        grid: {
          color: 'rgba(255, 255, 255, 0.05)',
          drawBorder: false,
        },
        border: {
          display: false,
        },
        ticks: {
          color: 'rgba(255, 255, 255, 0.6)',
          font: {
            size: 10,
            family: 'var(--font-inter)',
          },
          padding: 6.18,
          maxTicksLimit: 8,
        },
        title: {
          display: true,
          text: 'Suma (EUR)',
          color: 'rgba(255, 255, 255, 0.6)',
          font: {
            size: 10,
            family: 'var(--font-inter)',
          },
          padding: 6.18,
        },
      },
      x: {
        grid: {
          display: false,
        },
        border: {
          display: false,
        },
        ticks: {
          color: 'rgba(255, 255, 255, 0.6)',
          font: {
            size: 10,
            family: 'var(--font-inter)',
          },
          maxRotation: 30,
          minRotation: 30,
          padding: 6.18,
        },
      },
    },
    animation: {
      duration: 618, // Based on golden ratio
      easing: 'easeInOutQuart',
    },
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  if (error) {
    return (
      <div className="p-3 text-center">
        <p className="text-neon-pink text-[11px]">{error}</p>
      </div>
    );
  }

  if (transactions.length === 0) {
    return (
      <div className="p-3 text-center">
        <p className="text-white/50 text-[11px]">No transactions found.</p>
      </div>
    );
  }

  return (
    <div className="p-3">
      <h2 className="text-base font-medium text-white/90 mb-2 bg-clip-text bg-gradient-to-r from-neon-blue to-neon-purple">
        Bendros išlaidos pagal sektorių
      </h2>
      <div className="h-[218px] bg-glass-dark/30 backdrop-blur-sm rounded-[6.18px] p-1.5 border border-glass-light/20">
        <Bar data={chartData} options={options} />
      </div>
    </div>
  );
} 