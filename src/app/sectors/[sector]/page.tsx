'use client';

import { Chart, registerables } from 'chart.js';
import { motion } from 'framer-motion';
import { useParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import TransactionList from '../../../components/TransactionList';
import { getMPs, getSectors, getSubcategories, getTransactionsBySector, initDB } from '../../../lib/db';
import { MP, Sector, Subcategory, Transaction } from '../../../lib/types';

Chart.register(...registerables);

export default function SectorPage() {
  const params = useParams();
  const sectorId = Number(params.sector);
  const scatterChartRef = useRef<HTMLCanvasElement>(null);
  const scatterChartInstance = useRef<Chart | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sector, setSector] = useState<Sector | null>(null);
  const [subcategories, setSubcategories] = useState<Subcategory[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [mps, setMPs] = useState<MP[]>([]);

  useEffect(() => {
    async function loadData() {
      try {
        await initDB();
        const [sectors, loadedMPs] = await Promise.all([
          getSectors(),
          getMPs(),
        ]);
        const currentSector = sectors.find(s => s.id === sectorId);
        if (!currentSector) {
          setError('Sector not found');
          setIsLoading(false);
          return;
        }

        setSector(currentSector);
        setMPs(loadedMPs);
        const loadedSubcategories = getSubcategories(sectorId);
        setSubcategories(loadedSubcategories);
        const loadedTransactions = await getTransactionsBySector(currentSector.name);
        setTransactions(loadedTransactions);
        setIsLoading(false);
      } catch (err) {
        setError('Failed to load data. Please try again later.');
        setIsLoading(false);
      }
    }

    loadData();
  }, [sectorId]);

  useEffect(() => {
    if (!scatterChartRef.current || !transactions.length || !mps.length) return;

    if (scatterChartInstance.current) {
      scatterChartInstance.current.destroy();
    }

    const ctx = scatterChartRef.current.getContext('2d');
    if (!ctx) return;

    // Create image elements for MP photos
    const mpImages = mps.map(mp => {
      const img = new Image();
      img.src = mp.photoUrl;
      return img;
    });

    // Prepare data points
    const dataPoints = transactions.map((t, index) => ({
      x: new Date(t.date).getTime(),
      y: t.amount,
      mp: mps.find(mp => mp.id === t.mpId),
      image: mpImages[index % mpImages.length]
    }));

    scatterChartInstance.current = new Chart(ctx, {
      type: 'scatter',
      data: {
        datasets: [{
          data: dataPoints,
          pointStyle: dataPoints.map(d => d.image),
          pointRadius: 20,
          backgroundColor: 'rgba(75, 192, 192, 0.5)',
          borderColor: 'rgba(75, 192, 192, 1)',
        }]
      },
      options: {
        responsive: true,
        plugins: {
          title: {
            display: true,
            text: 'MP Spending Pattern',
            font: { size: 16 }
          },
          tooltip: {
            callbacks: {
              label: (context: any) => {
                const point = dataPoints[context.dataIndex];
                return [
                  `MP: ${point.mp?.name}`,
                  `Amount: €${point.y.toLocaleString()}`,
                  `Date: ${new Date(point.x).toLocaleDateString()}`
                ];
              }
            }
          }
        },
        scales: {
          x: {
            type: 'time',
            time: {
              unit: 'day'
            },
            title: {
              display: true,
              text: 'Date'
            }
          },
          y: {
            title: {
              display: true,
              text: 'Amount (€)'
            },
            beginAtZero: true
          }
        }
      }
    });

    return () => {
      if (scatterChartInstance.current) {
        scatterChartInstance.current.destroy();
      }
    };
  }, [transactions, mps]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-2xl text-gray-600">Loading...</div>
      </div>
    );
  }

  if (error || !sector) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-xl text-red-600">{error}</div>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-gray-100">
      <div className="container mx-auto px-4 py-8">
        <motion.h1
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-4xl font-bold text-gray-900 mb-8"
        >
          {sector.name} Sector Overview
        </motion.h1>

        <div className="grid grid-cols-1 gap-8 mb-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-lg shadow-lg p-6"
          >
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">
              MP Spending Pattern
            </h2>
            <div className="w-full h-[400px]">
              <canvas ref={scatterChartRef} />
            </div>
          </motion.div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="bg-white rounded-lg shadow-lg p-6"
            >
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">
                Subcategories
              </h2>
              <div className="space-y-4">
                {subcategories.map((subcategory) => (
                  <div
                    key={subcategory.id}
                    className="flex justify-between items-center p-4 bg-gray-50 rounded-lg"
                  >
                    <span className="font-medium">{subcategory.name}</span>
                    <span className="text-green-600 font-semibold">
                      €{subcategory.totalSpent.toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="bg-white rounded-lg shadow-lg p-6"
            >
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">
                Recent Transactions
              </h2>
              <TransactionList transactions={transactions} mps={mps} />
            </motion.div>
          </div>
        </div>
      </div>
    </main>
  );
} 