'use client';

import { getTransactions } from '@/lib/db';
import type { FilterState, MP, Sector, Transaction } from '@/lib/types';
import { useEffect, useState } from 'react';
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import LoadingSpinner from './LoadingSpinner';

interface ChartSummaryProps {
  mps: MP[];
  sectors: Sector[];
  filters: FilterState;
}

interface ChartData {
  name: string;
  value: number;
  color: string;
}

export default function ChartSummary({ filters, currentMP }: ChartSummaryProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [sectorData, setSectorData] = useState<ChartData[]>([]);
  const [monthlyData, setMonthlyData] = useState<{name: string; amount: number}[]>([]);
  const [mpRankings, setMpRankings] = useState<{name: string; amount: number}[]>([]);
  const [companyRankings, setCompanyRankings] = useState<{name: string; amount: number}[]>([]);
  const [activeTab, setActiveTab] = useState<'overview' | 'mps' | 'companies' | 'timeline'>('overview');

  // Format currency for display
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('lt-LT', { style: 'currency', currency: 'EUR' }).format(amount);
  };
  
  // Load and process data
  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const data = await getTransactions(filters);
        setTransactions(data);
        
        // Process sector data
        const sectorMap = new Map<string, number>();
        data.forEach(transaction => {
          const sector = transaction.company.sector.name;
          sectorMap.set(sector, (sectorMap.get(sector) || 0) + transaction.amount);
        });
        
        const colors = ['#00f0ff', '#8a2be2', '#ff10f0', '#0fff50', '#FFD700', '#FF6347', '#9370DB', '#20B2AA', '#FF4500'];
        
        const processedSectorData = Array.from(sectorMap.entries())
          .map(([name, value], index) => ({
            name,
            value,
            color: colors[index % colors.length]
          }))
          .sort((a, b) => b.value - a.value);
        
        setSectorData(processedSectorData);
        
        // Process monthly data
        const monthlyMap = new Map<string, number>();
        data.forEach(transaction => {
          const month = transaction.date.substring(0, 7); // YYYY-MM
          monthlyMap.set(month, (monthlyMap.get(month) || 0) + transaction.amount);
        });
        
        const processedMonthlyData = Array.from(monthlyMap.entries())
          .map(([name, amount]) => ({ 
            name: name.replace('-', '/'), 
            amount 
          }))
          .sort((a, b) => a.name.localeCompare(b.name));
        
        setMonthlyData(processedMonthlyData);
        
        // Process MP rankings
        const mpMap = new Map<string, number>();
        data.forEach(transaction => {
          const mp = transaction.mp.name;
          mpMap.set(mp, (mpMap.get(mp) || 0) + transaction.amount);
        });
        
        const processedMpRankings = Array.from(mpMap.entries())
          .map(([name, amount]) => ({ name, amount }))
          .sort((a, b) => b.amount - a.amount)
          .slice(0, 10); // Top 10
        
        setMpRankings(processedMpRankings);
        
        // Process company rankings
        const companyMap = new Map<string, number>();
        data.forEach(transaction => {
          const company = transaction.company.name;
          companyMap.set(company, (companyMap.get(company) || 0) + transaction.amount);
        });
        
        const processedCompanyRankings = Array.from(companyMap.entries())
          .map(([name, amount]) => ({ name, amount }))
          .sort((a, b) => b.amount - a.amount)
          .slice(0, 10); // Top 10
        
        setCompanyRankings(processedCompanyRankings);
        
      } catch (error) {
        console.error('Failed to load transactions:', error);
        setError('Nepavyko užkrauti duomenų. Bandykite dar kartą vėliau.');
      } finally {
        setLoading(false);
      }
    };
    
    loadData();
  }, [filters, currentMP]);
  
  // Custom tooltip for charts
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-glass-dark/90 border border-glass-light/20 p-3 rounded-lg shadow-md">
          <p className="text-white">{`${label}`}</p>
          <p className="text-neon-blue font-semibold">{formatCurrency(payload[0].value)}</p>
        </div>
      );
    }
    
    return null;
  };
  
  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <LoadingSpinner />
      </div>
    );
  }
  
  if (error) {
    return (
      <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 text-center h-96 flex flex-col items-center justify-center">
        <p className="text-red-400 mb-4">{error}</p>
        <button
          onClick={() => window.location.reload()}
          className="px-4 py-2 bg-red-500/20 hover:bg-red-500/30 rounded-lg text-red-400"
        >
          Bandyti dar kartą
        </button>
      </div>
    );
  }
  
  if (transactions.length === 0) {
    return (
      <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4 text-center h-96 flex flex-col items-center justify-center">
        <p className="text-blue-400">Nerasta duomenų pagal pasirinktus filtrus</p>
      </div>
    );
  }
  
  // Calculate total amount
  const totalAmount = transactions.reduce((sum, t) => sum + t.amount, 0);
  
  return (
    <div className="flex flex-col">
      <h2 className="text-xl font-bold mb-4">
        {currentMP 
          ? `${currentMP.name} išlaidų analizė` 
          : 'Mokesčių išlaidų analizė'}
      </h2>
      
      {/* Summary cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="lt-card p-6 border-l-4 border-lt-blue">
          <h3 className="text-lg font-semibold mb-4 text-lt-gray-dark">Bendra suma</h3>
          <div className="text-4xl font-bold text-lt-blue mb-2">
            {formatCurrency(totalAmount)}
          </div>
          <div className="text-sm text-lt-gray-dark">
            {transactions.length} transakcijų
          </div>
        </div>
        
        <div className="lt-card p-6 border-l-4 border-lt-green">
          <h3 className="text-lg font-semibold mb-4 text-lt-gray-dark">Vidutinė suma</h3>
          <div className="text-4xl font-bold text-lt-green mb-2">
            {formatCurrency(totalAmount / transactions.length)}
          </div>
          <div className="text-sm text-lt-gray-dark">
            per transakciją
          </div>
        </div>
        
        <div className="lt-card p-6 border-l-4 border-lt-yellow">
          <h3 className="text-lg font-semibold mb-4 text-lt-gray-dark">Didžiausia suma</h3>
          <div className="text-4xl font-bold text-lt-yellow mb-2">
            {formatCurrency(Math.max(...transactions.map(t => t.amount)))}
          </div>
          <div className="text-sm text-lt-gray-dark">
            didžiausia transakcija
          </div>
        </div>
      </div>
      
      {/* Tab navigation */}
      <div className="flex border-b border-lt-gray/30 mb-6">
        <button
          onClick={() => setActiveTab('overview')}
          className={`px-4 py-2 flex items-center ${activeTab === 'overview' 
            ? 'text-lt-blue border-b-2 border-lt-blue font-medium' 
            : 'text-lt-gray-dark hover:text-lt-blue-dark'}`}
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
            <path d="M2 10a8 8 0 018-8v8h8a8 8 0 11-16 0z" />
            <path d="M12 2.252A8.014 8.014 0 0117.748 8H12V2.252z" />
          </svg>
          Sektorių apžvalga
        </button>
        <button
          onClick={() => setActiveTab('mps')}
          className={`px-4 py-2 flex items-center ${activeTab === 'mps' 
            ? 'text-lt-green border-b-2 border-lt-green font-medium' 
            : 'text-lt-gray-dark hover:text-lt-green'}`}
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
          </svg>
          Parlamentarų reitingai
        </button>
        <button
          onClick={() => setActiveTab('companies')}
          className={`px-4 py-2 flex items-center ${activeTab === 'companies' 
            ? 'text-lt-red border-b-2 border-lt-red font-medium' 
            : 'text-lt-gray-dark hover:text-lt-red'}`}
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M4 4a2 2 0 012-2h8a2 2 0 012 2v12a1 1 0 01-1 1h-2a1 1 0 01-1-1v-2a1 1 0 00-1-1H9a1 1 0 00-1 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V4zm3 1h2v2H7V5zm2 4H7v2h2V9zm2-4h2v2h-2V5zm2 4h-2v2h2V9z" clipRule="evenodd" />
          </svg>
          Įmonių reitingai
        </button>
        <button
          onClick={() => setActiveTab('timeline')}
          className={`px-4 py-2 flex items-center ${activeTab === 'timeline' 
            ? 'text-lt-yellow border-b-2 border-lt-yellow font-medium' 
            : 'text-lt-gray-dark hover:text-lt-yellow'}`}
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd" />
          </svg>
          Laiko juosta
        </button>
      </div>
      
      {/* Chart content based on active tab */}
      <div className="lt-card p-6 bg-white">
        {activeTab === 'overview' && (
          <div>
            <h3 className="text-lg font-semibold mb-4 text-lt-gray-dark">Išlaidos pagal sektorius</h3>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="h-80 border border-lt-gray/20 rounded-lg p-4">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={sectorData}
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      dataKey="value"
                      label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                      labelLine={true}
                    >
                      {sectorData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value: any) => formatCurrency(value)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              
              <div className="space-y-2">
                {sectorData.map((sector, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-glass-dark/50 rounded-lg">
                    <div className="flex items-center">
                      <div className="w-3 h-3 rounded-full mr-2" style={{ backgroundColor: sector.color }}></div>
                      <span>{sector.name}</span>
                    </div>
                    <div className="font-medium">
                      {formatCurrency(sector.value)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
        
        {activeTab === 'mps' && (
          <div>
            <h3 className="text-lg font-semibold mb-4">Top 10 parlamentarų pagal išlaidas</h3>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={mpRankings}
                  layout="vertical"
                  margin={{ top: 10, right: 30, left: 100, bottom: 10 }}
                >
                  <XAxis type="number" />
                  <YAxis type="category" dataKey="name" width={100} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="amount" fill="#ff10f0">
                    {mpRankings.map((entry, index) => (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={entry.name === currentMP?.name ? '#ff10f0' : '#ff10f080'} 
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            
            {currentMP && mpRankings.findIndex(mp => mp.name === currentMP.name) === -1 && (
              <div className="mt-4 p-3 bg-glass-dark/50 rounded-lg">
                <p className="text-neon-pink">
                  {currentMP.name} nėra Top 10 parlamentarų pagal išlaidas.
                </p>
              </div>
            )}
          </div>
        )}
        
        {activeTab === 'companies' && (
          <div>
            <h3 className="text-lg font-semibold mb-4">Top 10 įmonių pagal gautas lėšas</h3>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={companyRankings}
                  layout="vertical"
                  margin={{ top: 10, right: 30, left: 100, bottom: 10 }}
                >
                  <XAxis type="number" />
                  <YAxis type="category" dataKey="name" width={100} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="amount" fill="#8a2be2" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
        
        {activeTab === 'timeline' && (
          <div>
            <h3 className="text-lg font-semibold mb-4">Išlaidų pasiskirstymas per laiką</h3>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={monthlyData}
                  margin={{ top: 10, right: 30, left: 0, bottom: 30 }}
                >
                  <XAxis dataKey="name" angle={-45} textAnchor="end" height={70} />
                  <YAxis />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="amount" fill="#0fff50" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>
      
      {/* Transaction list */}
      <div className="mt-6 bg-glass-dark/30 rounded-lg p-6 border border-glass-light/20">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">Naujausios transakcijos</h3>
          <span className="text-sm text-gray-400">Rodoma 10 iš {transactions.length}</span>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-glass-light/20">
                <th className="py-2 text-left">Data</th>
                <th className="py-2 text-left">Parlamentaras</th>
                <th className="py-2 text-left">Įmonė</th>
                <th className="py-2 text-left">Suma</th>
                <th className="py-2 text-left">Sektorius</th>
              </tr>
            </thead>
            <tbody>
              {transactions
                .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                .slice(0, 10)
                .map((t, i) => (
                <tr key={i} className="hover:bg-glass-dark/50">
                  <td className="py-2">{t.date}</td>
                  <td className="py-2">{t.mp.name}</td>
                  <td className="py-2">{t.company.name}</td>
                  <td className="py-2 font-bold text-neon-blue">{formatCurrency(t.amount)}</td>
                  <td className="py-2">{t.company.sector.name}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
} 