'use client';

import ChartSummary from '@/components/ChartSummary';
import CorruptionDetection from '@/components/CorruptionDetection';
import LoadingSpinner from '@/components/LoadingSpinner';
import TaxFlowVisualization from '@/components/TaxFlowVisualization';
import { getMPs, getSectors, initDB } from '@/lib/db';
import { FilterState, MP, Sector } from '@/lib/types';
import { useEffect, useState } from 'react';
import { useInView } from 'react-intersection-observer';

export default function Home() {
  // State
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mps, setMPs] = useState<MP[]>([]);
  const [sectors, setSectors] = useState<Sector[]>([]);
  const [filters, setFilters] = useState<FilterState>({
    mp: null,
    sector: null,
    startDate: null,
    endDate: null,
    minAmount: null,
    maxAmount: null,
  });
  const [currentMP, setCurrentMP] = useState<MP | null>(null);
  const [activeView, setActiveView] = useState<'flow' | 'charts' | 'corruption'>('flow');
  
  // Refs for scroll-based animations with InView hooks
  const { ref: flowRef, inView: flowInView } = useInView({ threshold: 0.3, triggerOnce: false });
  const { ref: chartsRef, inView: chartsInView } = useInView({ threshold: 0.3, triggerOnce: false });
  const { ref: corruptionRef, inView: corruptionInView } = useInView({ threshold: 0.3, triggerOnce: false });
  
  // Init database and load data
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        
        // Initialize the database
        await initDB();
        
        // Load MPs and sectors for filters
        const mpData = await getMPs();
        const sectorData = await getSectors();
        
        setMPs(mpData);
        setSectors(sectorData);
        setLoading(false);
      } catch (err) {
        console.error('Failed to load data:', err);
        setError('Nepavyko užkrauti duomenų. Bandykite dar kartą vėliau.');
        setLoading(false);
      }
    };
    
    loadData();
  }, []);
  
  // Handle filter changes
  const handleFilterChange = (name: string, value: any) => {
    setFilters(prev => ({ ...prev, [name]: value }));
    
    // If MP filter changed, update current MP
    if (name === 'mp' && value) {
      const selected = mps.find(mp => mp.id === value);
      setCurrentMP(selected || null);
    } else if (name === 'mp' && !value) {
      setCurrentMP(null);
    }
  };
  
  // Handle MP selection from visualization
  const handleMPSelect = (mpId: number) => {
    const selected = mps.find(mp => mp.id === mpId);
    if (selected) {
      setCurrentMP(selected);
      setFilters(prev => ({ ...prev, mp: mpId }));
      
      // Scroll to chart section
      setActiveView('charts');
      document.getElementById('charts-section')?.scrollIntoView({ behavior: 'smooth' });
    }
  };
  
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-lt-gray">
        <div className="lt-card p-12 bg-white">
          <LoadingSpinner />
        </div>
      </div>
    );
  }
  
  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-lt-gray">
        <div className="lt-card max-w-lg text-center p-8 border-l-4 border-lt-red">
          <div className="text-lt-red text-4xl mb-4">⚠️</div>
          <h1 className="text-xl font-bold text-lt-gray-dark mb-2">Įvyko klaida</h1>
          <p className="text-lt-gray-dark mb-6">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="lt-button-primary"
          >
            Bandyti dar kartą
          </button>
        </div>
      </div>
    );
  }
  
  return (
    <main className="min-h-screen pb-20 bg-lt-gray">
      {/* Hero header */}
      <div className="bg-gradient-to-r from-lt-blue to-lt-blue-light text-white py-10 mb-8 shadow-md">
        <div className="lt-container">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div>
              <h1 className="text-3xl md:text-4xl font-bold mb-2 flex items-center">
                <span className="mr-2">Lietuvos</span>
                <div className="flex items-center space-x-1">
                  <span className="text-lt-yellow">Mo</span>
                  <span className="text-lt-green">ke</span>
                  <span className="text-lt-red">sčių</span>
                </div>
                <span className="ml-2">Vizualizacija</span>
              </h1>
              <p className="text-white/90 max-w-2xl">
                Interaktyvi platforma, leidžianti pilnai sekti valstybės išlaidas nuo mokesčių mokėtojo iki galutinio naudotojo, užtikrinant visišką skaidrumą.
              </p>
            </div>
            
            <div className="flex space-x-4">
              <a href="#flow-section" 
                onClick={() => setActiveView('flow')}
                className={`lt-button bg-white/10 text-white hover:bg-white/20 ${activeView === 'flow' ? 'border-b-2 border-lt-yellow' : ''}`}>
                Mokesčių srautas
              </a>
              <a href="#charts-section" 
                onClick={() => setActiveView('charts')}
                className={`lt-button bg-white/10 text-white hover:bg-white/20 ${activeView === 'charts' ? 'border-b-2 border-lt-green' : ''}`}>
                Analizė
              </a>
              <a href="#corruption-section" 
                onClick={() => setActiveView('corruption')}
                className={`lt-button bg-white/10 text-white hover:bg-white/20 ${activeView === 'corruption' ? 'border-b-2 border-lt-red' : ''}`}>
                Anomalijos
              </a>
            </div>
          </div>
        </div>
      </div>
      
      {/* Filters section */}
      <div className="lt-container mb-8">
        <div className="lt-card p-6">
          <h2 className="text-xl font-bold mb-4 text-lt-gray-dark flex items-center">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2 text-lt-blue" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M3 3a1 1 0 011-1h12a1 1 0 011 1v3a1 1 0 01-.293.707L12 11.414V15a1 1 0 01-.293.707l-2 2A1 1 0 018 17v-5.586L3.293 6.707A1 1 0 013 6V3z" clipRule="evenodd" />
            </svg>
            Filtrai
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-x-6 gap-y-4">
            {/* MP select */}
            <div>
              <label htmlFor="mp-select" className="lt-label">Parlamentaras</label>
              <div className="relative">
                <select
                  id="mp-select"
                  className="lt-select w-full"
                  value={filters.mp || ''}
                  onChange={(e) => handleFilterChange('mp', e.target.value ? Number(e.target.value) : null)}
                >
                  <option value="">Visi parlamentarai</option>
                  {mps.map((mp) => (
                    <option key={mp.id} value={mp.id}>{mp.name}</option>
                  ))}
                </select>
                <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none">
                  <svg className="w-4 h-4 text-lt-gray-dark" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                </div>
              </div>
            </div>
            
            {/* Sector select */}
            <div>
              <label htmlFor="sector-select" className="lt-label">Sektorius</label>
              <div className="relative">
                <select
                  id="sector-select" 
                  className="lt-select w-full"
                  value={filters.sector || ''}
                  onChange={(e) => handleFilterChange('sector', e.target.value ? Number(e.target.value) : null)}
                >
                  <option value="">Visi sektoriai</option>
                  {sectors.map((sector) => (
                    <option key={sector.id} value={sector.id}>{sector.name}</option>
                  ))}
                </select>
                <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none">
                  <svg className="w-4 h-4 text-lt-gray-dark" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                </div>
              </div>
            </div>
            
            {/* Amount range */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="min-amount" className="lt-label">Min suma (€)</label>
                <input
                  id="min-amount"
                  type="number"
                  className="lt-input w-full"
                  value={filters.minAmount || ''}
                  onChange={(e) => handleFilterChange('minAmount', e.target.value ? Number(e.target.value) : null)}
                  placeholder="Min €"
                />
              </div>
              <div>
                <label htmlFor="max-amount" className="lt-label">Max suma (€)</label>
                <input
                  id="max-amount"
                  type="number"
                  className="lt-input w-full"
                  value={filters.maxAmount || ''}
                  onChange={(e) => handleFilterChange('maxAmount', e.target.value ? Number(e.target.value) : null)}
                  placeholder="Max €"
                />
              </div>
            </div>
            
            {/* Date range */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="start-date" className="lt-label">Pradžios data</label>
                <input
                  id="start-date"
                  type="date"
                  className="lt-input w-full"
                  value={filters.startDate || ''}
                  onChange={(e) => handleFilterChange('startDate', e.target.value || null)}
                />
              </div>
              <div>
                <label htmlFor="end-date" className="lt-label">Pabaigos data</label>
                <input
                  id="end-date"
                  type="date"
                  className="lt-input w-full"
                  value={filters.endDate || ''}
                  onChange={(e) => handleFilterChange('endDate', e.target.value || null)}
                />
              </div>
            </div>
            
            {/* Reset button */}
            <div className="md:col-start-3 flex justify-end items-end">
              <button
                onClick={() => {
                  setFilters({
                    mp: null,
                    sector: null,
                    startDate: null,
                    endDate: null,
                    minAmount: null,
                    maxAmount: null,
                  });
                  setCurrentMP(null);
                }}
                className="lt-button-secondary"
              >
                Atstatyti filtrus
              </button>
            </div>
          </div>
        </div>
      </div>
      
      {/* Tax Flow Visualization Section */}
      <section
        id="flow-section"
        ref={flowRef}
        className={`lt-container lt-spacing ${flowInView ? 'animate-bounce-subtle' : 'opacity-60'}`}
      >
        <div className="lt-card p-6">
          <div className="h-[600px]">
            <TaxFlowVisualization 
              filters={filters}
              onMPSelect={handleMPSelect}
              currentMP={currentMP}
            />
          </div>
          
          <div className="mt-6 p-4 bg-lt-gray/30 rounded-lt text-lt-gray-dark">
            <h3 className="font-bold mb-2 flex items-center">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2 text-lt-blue" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
              </svg>
              Kaip skaityti vizualizaciją
            </h3>
            <p>
              Šioje vizualizacijoje matote mokesčių srautą nuo mokesčių mokėtojų, per prezidentą Gitanas Nausėdą ir 141 Seimo narį, iki įmonių, gaunančių vyriausybės lėšas. Spauskite ant parlamento nario, kad pamatytumėte detalesnę jo išlaidų analizę.
            </p>
          </div>
        </div>
      </section>
      
      {/* Chart Summary Section */}
      <section
        id="charts-section"
        ref={chartsRef}
        className={`lt-container lt-spacing ${chartsInView ? 'animate-bounce-subtle' : 'opacity-60'}`}
      >
        <div className="lt-card p-6">
          <ChartSummary
            filters={filters}
            currentMP={currentMP}
          />
        </div>
      </section>
      
      {/* Corruption Detection Section */}
      <section
        id="corruption-section"
        ref={corruptionRef}
        className={`lt-container lt-spacing ${corruptionInView ? 'animate-bounce-subtle' : 'opacity-60'}`}
      >
        <div className="lt-card p-6 border-l-4 border-lt-red">
          <CorruptionDetection
            filters={filters}
            currentMP={currentMP}
            onMPSelect={handleMPSelect}
          />
        </div>
      </section>
      
      {/* Footer */}
      <footer className="bg-lt-gray-dark text-white py-10 mt-12">
        <div className="lt-container">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <div>
              <h2 className="text-xl font-bold mb-2">Lietuvos Mokesčių Vizualizacija</h2>
              <p className="text-white/70">Dirbame už skaidrią Lietuvą</p>
            </div>
            
            <div className="mt-4 md:mt-0">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-6 bg-lt-yellow"></div>
                <div className="w-8 h-6 bg-lt-green"></div>
                <div className="w-8 h-6 bg-lt-red"></div>
              </div>
              <p className="text-sm text-white/70 mt-2">© 2025 Viešųjų finansų stebėsenos iniciatyva</p>
            </div>
          </div>
        </div>
      </footer>
    </main>
  );
}
