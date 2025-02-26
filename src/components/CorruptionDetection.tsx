'use client';

import { getTransactions } from '@/lib/db';
import type { FilterState, MP, Transaction, Sector } from '@/lib/types';
import { useEffect, useState } from 'react';
import LoadingSpinner from './LoadingSpinner';

interface CorruptionAnalysis {
  high_value_transactions: Transaction[];
  frequent_company_interactions: { [key: string]: { company: string, count: number }[] };
  unusual_spending_patterns: {
    mp: string;
    month: string;
    amount: number;
    z_score: number;
  }[];
  suspicious_mp_ids: string[];
}

interface CorruptionDetectionProps {
  mps: MP[];
  sectors: Sector[];
  filters: FilterState;
  currentMP: MP | null;
  onMPSelect?: (mpId: number) => void;
}

export default function CorruptionDetection({ mps, sectors, filters, currentMP, onMPSelect }: CorruptionDetectionProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [analysis, setAnalysis] = useState<CorruptionAnalysis | null>(null);
  const [activeTab, setActiveTab] = useState<'high-value' | 'frequent' | 'unusual'>('high-value');
  const [selectedMP, setSelectedMP] = useState<string | null>(null);
  const [selectedCompany, setSelectedCompany] = useState<string | null>(null);

  // Format currency for display
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('lt-LT', { style: 'currency', currency: 'EUR' }).format(amount);
  };

  // Load transaction data
  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const data = await getTransactions(filters);
        setTransactions(data);
        
        // Generate analysis based on transactions
        const analysisResult = await generateAnalysis(data);
        setAnalysis(analysisResult);
        
        setLoading(false);
      } catch (error) {
        console.error('Failed to load corruption data:', error);
        setError('Nepavyko užkrauti duomenų apie galimas anomalijas.');
        setLoading(false);
      }
    };
    
    loadData();
  }, [filters]);

  // Generate analysis for corruption detection
  const generateAnalysis = async (transactionsData: Transaction[]): Promise<CorruptionAnalysis> => {
    // This would normally come from a Python ML script, but we'll simulate it here
    const result: CorruptionAnalysis = {
      high_value_transactions: [],
      frequent_company_interactions: {},
      unusual_spending_patterns: [],
      suspicious_mp_ids: []
    };
    
    // 1. High value transactions (top 5%)
    const sortedByAmount = [...transactionsData].sort((a, b) => b.amount - a.amount);
    const highValueCount = Math.max(Math.ceil(sortedByAmount.length * 0.05), 1);
    result.high_value_transactions = sortedByAmount.slice(0, highValueCount);
    
    // Track suspicious MPs
    const suspiciousMPs = new Set<string>();
    
    // Add MPs with high value transactions
    result.high_value_transactions.forEach(t => {
      const mpName = t.mp?.name || t.mp_name || t.mpName || '';
      if (mpName) suspiciousMPs.add(mpName);
    });
    
    // 2. Frequent company interactions (MPs with >3 transactions with same company)
    const mpCompanyCounts: { [key: string]: { [key: string]: number } } = {};
    
    transactionsData.forEach(t => {
      const mpName = t.mp?.name || t.mp_name || t.mpName || '';
      const company = t.company?.name || t.company || '';
      
      if (!mpName || !company) return;
      
      if (!mpCompanyCounts[mpName]) {
        mpCompanyCounts[mpName] = {};
      }
      
      mpCompanyCounts[mpName][company] = (mpCompanyCounts[mpName][company] || 0) + 1;
    });
    
    // Find MPs with frequent interactions
    Object.entries(mpCompanyCounts).forEach(([mpName, companies]) => {
      const frequentCompanies = Object.entries(companies)
        .filter(([_, count]) => count >= 3)
        .map(([company, count]) => ({ company, count }));
      
      if (frequentCompanies.length > 0) {
        result.frequent_company_interactions[mpName] = frequentCompanies;
        suspiciousMPs.add(mpName);
      }
    });
    
    // 3. Unusual spending patterns (based on z-score)
    // Group transactions by MP and month
    const mpMonthlySpending: { [key: string]: { [key: string]: number } } = {};
    
    transactionsData.forEach(t => {
      const mpName = t.mp?.name || t.mp_name || t.mpName || '';
      if (!mpName) return;
      
      const date = new Date(t.date);
      const month = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      
      if (!mpMonthlySpending[mpName]) {
        mpMonthlySpending[mpName] = {};
      }
      
      mpMonthlySpending[mpName][month] = (mpMonthlySpending[mpName][month] || 0) + t.amount;
    });
    
    // Calculate z-scores for each MP's monthly spending
    Object.entries(mpMonthlySpending).forEach(([mpName, months]) => {
      const values = Object.values(months);
      if (values.length < 2) return; // Need at least 2 data points for standard deviation
      
      // Calculate mean and standard deviation
      const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
      const stdDev = Math.sqrt(
        values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length
      );
      
      if (stdDev === 0) return; // Skip if no variation
      
      // Find months with unusual spending (z-score > 2 or < -2)
      Object.entries(months).forEach(([month, amount]) => {
        const zScore = (amount - mean) / stdDev;
        if (Math.abs(zScore) > 2) {
          result.unusual_spending_patterns.push({
            mp: mpName,
            month,
            amount,
            z_score: zScore
          });
          
          suspiciousMPs.add(mpName);
        }
      });
    });
    
    // Convert Set to array for suspicious MP IDs
    result.suspicious_mp_ids = Array.from(suspiciousMPs);
    
    return result;
  };
  
  // Handle MP selection
  const handleMPClick = (mpName: string) => {
    setSelectedMP(mpName);
    setSelectedCompany(null);
    
    if (onMPSelect) {
      // Find the MP ID from transactions
      const mp = transactions.find(t => 
        (t.mp?.name === mpName) || 
        (t.mp_name === mpName) || 
        (t.mpName === mpName)
      )?.mp;
      
      if (mp && mp.id) {
        onMPSelect(mp.id);
      }
    }
  };
  
  // Handle company selection
  const handleCompanyClick = (company: string) => {
    setSelectedCompany(company);
    setSelectedMP(null);
  };
  
  // Filter transactions based on selected MP or company
  const getFilteredTransactions = () => {
    if (selectedMP) {
      return transactions.filter(t => 
        (t.mp?.name === selectedMP) || 
        (t.mp_name === selectedMP) || 
        (t.mpName === selectedMP)
      );
    }
    
    if (selectedCompany) {
      return transactions.filter(t => 
        (t.company?.name === selectedCompany) || 
        (t.company === selectedCompany)
      );
    }
    
    return transactions;
  };
  
  // Get CSS class for suspicion score display
  const getSuspiciousScoreClass = (score: number) => {
    if (score >= 3) return 'bg-lt-red/10 text-lt-red border border-lt-red/30';
    if (score >= 2) return 'bg-lt-yellow/10 text-lt-gray-dark border border-lt-yellow/30';
    if (score >= 1) return 'bg-lt-green/10 text-lt-green border border-lt-green/30'; 
    return 'bg-lt-blue/10 text-lt-blue border border-lt-blue/30';
  };
  
  // Calculate suspicion score for an MP
  const calculateSuspicionScore = (mpName: string): number => {
    if (!analysis) return 0;
    
    let score = 0;
    
    // Check high value transactions
    if (analysis.high_value_transactions.some(t => 
      (t.mp?.name === mpName) || (t.mp_name === mpName) || (t.mpName === mpName)
    )) {
      score += 1;
    }
    
    // Check frequent company interactions
    if (analysis.frequent_company_interactions[mpName]) {
      score += 1;
    }
    
    // Check unusual spending patterns
    if (analysis.unusual_spending_patterns.some(p => p.mp === mpName)) {
      score += 1;
    }
    
    return score;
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
  
  if (!analysis) {
    return (
      <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4 text-center h-96 flex flex-col items-center justify-center">
        <p className="text-blue-400">Nėra duomenų analizei</p>
      </div>
    );
  }
  
  return (
    <div className="space-y-6">
      {/* Educational content */}
      <div className="lt-card p-4 mb-6 bg-lt-gray/10">
        <h3 className="text-lg font-semibold mb-2 text-lt-gray-dark">Anomalijų aptikimo metodika</h3>
        <p className="text-lt-gray-dark mb-4 text-sm">
          Sistema analizuoja išlaidų modelius, ieškodama kelių rūšių įtartinų veiksmų:
        </p>
        <ul className="list-disc list-inside text-sm text-lt-gray-dark space-y-2">
          <li>
            <span className="font-medium">Didelės vertės transakcijos</span> - 
            transakcijos, kurios patenka į viršutinį 5% pagal sumą
          </li>
          <li>
            <span className="font-medium">Dažni ryšiai su įmonėmis</span> - 
            parlamentarai, kurie turi tris ar daugiau transakcijų su ta pačia įmone
          </li>
          <li>
            <span className="font-medium">Neįprasti išlaidų modeliai</span> - 
            parlamentarai, kurių išlaidos konkretų mėnesį labai skiriasi nuo jų vidurkio (z-reikšmė > 2)
          </li>
        </ul>
        <p className="text-lt-gray-dark mt-4 text-sm italic">
          Pastaba: Šios anomalijos nebūtinai rodo korupciją, tačiau gali būti signalas detalesniam tyrimui.
        </p>
      </div>
      
      {/* Analysis tabs */}
      <div className="flex border-b border-lt-gray/30 mb-6">
        <button
          onClick={() => setActiveTab('high-value')}
          className={`px-4 py-2 flex items-center ${
            activeTab === 'high-value' 
              ? 'text-lt-red border-b-2 border-lt-red font-medium' 
              : 'text-lt-gray-dark hover:text-lt-red'
          }`}
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M12 7a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0V8.414l-4.293 4.293a1 1 0 01-1.414 0L8 10.414l-4.293 4.293a1 1 0 01-1.414-1.414l5-5a1 1 0 011.414 0L11 10.586 14.586 7H12z" clipRule="evenodd" />
          </svg>
          Didelės vertės
        </button>
        <button
          onClick={() => setActiveTab('frequent')}
          className={`px-4 py-2 flex items-center ${
            activeTab === 'frequent' 
              ? 'text-lt-yellow border-b-2 border-lt-yellow font-medium' 
              : 'text-lt-gray-dark hover:text-lt-yellow'
          }`}
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
            <path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3zM6 8a2 2 0 11-4 0 2 2 0 014 0zM16 18v-3a5.972 5.972 0 00-.75-2.906A3.005 3.005 0 0119 15v3h-3zM4.75 12.094A5.973 5.973 0 004 15v3H1v-3a3 3 0 013.75-2.906z" />
          </svg>
          Dažni ryšiai
        </button>
        <button
          onClick={() => setActiveTab('unusual')}
          className={`px-4 py-2 flex items-center ${
            activeTab === 'unusual' 
              ? 'text-lt-green border-b-2 border-lt-green font-medium' 
              : 'text-lt-gray-dark hover:text-lt-green'
          }`}
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          Neįprasti išlaidų modeliai
        </button>
      </div>
      
      {/* Selected entity info */}
      {(selectedMP || selectedCompany) && (
        <div className="bg-glass-dark/50 p-4 rounded-lg border border-glass-light/20 mb-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold">
              {selectedMP ? `Parlamentaras: ${selectedMP}` : `Įmonė: ${selectedCompany}`}
              {selectedMP && (
                <span className={`ml-3 text-sm px-2 py-0.5 rounded-full ${getSuspiciousScoreClass(calculateSuspicionScore(selectedMP))}`}>
                  Įtartinumo lygis: {calculateSuspicionScore(selectedMP)}/3
                </span>
              )}
            </h3>
            
            <button
              onClick={() => {
                setSelectedMP(null);
                setSelectedCompany(null);
              }}
              className="bg-red-500/20 hover:bg-red-500/30 text-red-400 px-3 py-1 rounded-full"
            >
              Išvalyti
            </button>
          </div>
          
          <div className="mt-4">
            <h4 className="text-sm text-gray-400 mb-2">Transakcijos ({getFilteredTransactions().length})</h4>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-glass-light/20">
                    <th className="px-2 py-2 text-left">Data</th>
                    <th className="px-2 py-2 text-left">{selectedMP ? 'Įmonė' : 'Parlamentaras'}</th>
                    <th className="px-2 py-2 text-left">Suma</th>
                    <th className="px-2 py-2 text-left">Sektorius</th>
                    <th className="px-2 py-2 text-left">Aprašymas</th>
                  </tr>
                </thead>
                <tbody>
                  {getFilteredTransactions()
                    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                    .slice(0, 10)
                    .map((t, i) => (
                      <tr key={i} className="hover:bg-glass-dark/70">
                        <td className="px-2 py-2">{t.date}</td>
                        <td className="px-2 py-2">
                          {selectedMP ? (t.company?.name || t.company) : (t.mp?.name || t.mp_name || t.mpName)}
                        </td>
                        <td className="px-2 py-2 font-bold text-neon-blue">{formatCurrency(t.amount)}</td>
                        <td className="px-2 py-2">{t.sector?.name || t.sector}</td>
                        <td className="px-2 py-2">{t.description}</td>
                      </tr>
                    ))
                  }
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
      
      {/* Tab content */}
      <div className="bg-glass-dark/30 p-6 rounded-lg border border-glass-light/20">
        {activeTab === 'high-value' && (
          <div>
            <h3 className="text-lg font-semibold mb-4 text-neon-blue">
              Didelės vertės transakcijos ({analysis.high_value_transactions.length})
            </h3>
            {analysis.high_value_transactions.length === 0 ? (
              <p className="text-gray-400">Nerasta didelės vertės transakcijų</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-glass-light/20">
                      <th className="px-2 py-2 text-left">Data</th>
                      <th className="px-2 py-2 text-left">Parlamentaras</th>
                      <th className="px-2 py-2 text-left">Įmonė</th>
                      <th className="px-2 py-2 text-left">Suma</th>
                      <th className="px-2 py-2 text-left">Sektorius</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analysis.high_value_transactions.map((t, i) => (
                      <tr key={i} className="hover:bg-glass-dark/70">
                        <td className="px-2 py-2">{t.date}</td>
                        <td className="px-2 py-2">
                          <button
                            className="text-neon-blue hover:underline"
                            onClick={() => handleMPClick(t.mp?.name || t.mp_name || t.mpName || '')}
                          >
                            {t.mp?.name || t.mp_name || t.mpName}
                          </button>
                        </td>
                        <td className="px-2 py-2">
                          <button
                            className="text-neon-pink hover:underline"
                            onClick={() => handleCompanyClick(t.company?.name || t.company || '')}
                          >
                            {t.company?.name || t.company}
                          </button>
                        </td>
                        <td className="px-2 py-2 font-bold text-neon-blue">{formatCurrency(t.amount)}</td>
                        <td className="px-2 py-2">{t.sector?.name || t.sector}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
        
        {activeTab === 'frequent' && (
          <div>
            <h3 className="text-lg font-semibold mb-4 text-neon-pink">
              Dažni ryšiai su įmonėmis ({Object.keys(analysis.frequent_company_interactions).length})
            </h3>
            {Object.keys(analysis.frequent_company_interactions).length === 0 ? (
              <p className="text-gray-400">Nerasta dažnų ryšių su įmonėmis</p>
            ) : (
              <div className="space-y-6">
                {Object.entries(analysis.frequent_company_interactions).map(([mp, companies], i) => (
                  <div key={i} className="bg-glass-dark/30 p-4 rounded-lg">
                    <h4 className="font-medium mb-3">
                      <button
                        className="text-neon-blue hover:underline"
                        onClick={() => handleMPClick(mp)}
                      >
                        {mp}
                      </button>
                      <span className="ml-2 text-sm px-2 py-0.5 rounded-full bg-neon-pink/20 text-neon-pink">
                        {companies.length} įmonės
                      </span>
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {companies.map((c, i) => (
                        <div key={i} className="bg-glass-dark/50 p-3 rounded-lg flex justify-between items-center">
                          <button
                            className="text-neon-pink hover:underline"
                            onClick={() => handleCompanyClick(c.company)}
                          >
                            {c.company}
                          </button>
                          <span className="text-sm px-2 py-0.5 rounded-full bg-glass-dark/70">
                            {c.count} transakcijos
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        
        {activeTab === 'unusual' && (
          <div>
            <h3 className="text-lg font-semibold mb-4 text-neon-green">
              Neįprasti išlaidų modeliai ({analysis.unusual_spending_patterns.length})
            </h3>
            {analysis.unusual_spending_patterns.length === 0 ? (
              <p className="text-gray-400">Nerasta neįprastų išlaidų modelių</p>
            ) : (
              <div className="space-y-4">
                {analysis.unusual_spending_patterns.map((pattern, i) => (
                  <div key={i} className="bg-glass-dark/30 p-4 rounded-lg">
                    <div className="flex justify-between items-center mb-2">
                      <button
                        className="text-neon-blue hover:underline"
                        onClick={() => handleMPClick(pattern.mp)}
                      >
                        {pattern.mp}
                      </button>
                      <div className={`px-3 py-1 rounded-full text-sm ${pattern.z_score > 0 ? 'bg-red-500/20 text-red-400' : 'bg-blue-500/20 text-blue-400'}`}>
                        {pattern.z_score > 0 ? 'Neįprastai didelės išlaidos' : 'Neįprastai mažos išlaidos'}
                      </div>
                    </div>
                    <div className="flex justify-between items-center">
                      <div>
                        <div className="text-sm text-gray-400">Laikotarpis</div>
                        <div>{pattern.month}</div>
                      </div>
                      <div>
                        <div className="text-sm text-gray-400">Suma</div>
                        <div className="font-bold text-neon-green">{formatCurrency(pattern.amount)}</div>
                      </div>
                      <div>
                        <div className="text-sm text-gray-400">Z-Score</div>
                        <div className={pattern.z_score > 0 ? 'text-red-400' : 'text-blue-400'}>
                          {pattern.z_score.toFixed(2)}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
} 