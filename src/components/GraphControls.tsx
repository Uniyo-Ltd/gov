'use client';

import { motion } from 'framer-motion';
import { useState } from 'react';

interface GraphControlsProps {
  onFilterChange: (filters: any) => void;
  onLayoutChange: (layout: string) => void;
  onAutoRotateChange: (enabled: boolean) => void;
  onHighlightSuspiciousChange: (enabled: boolean) => void;
}

export default function GraphControls({
  onFilterChange,
  onLayoutChange,
  onAutoRotateChange,
  onHighlightSuspiciousChange
}: GraphControlsProps) {
  const [dateRange, setDateRange] = useState({ start: '', end: '' });
  const [selectedSector, setSelectedSector] = useState('');
  const [autoRotate, setAutoRotate] = useState(true);
  const [highlightSuspicious, setHighlightSuspicious] = useState(false);
  const [isExpanded, setIsExpanded] = useState(true);

  const handleDateChange = (type: 'start' | 'end', value: string) => {
    const newRange = { ...dateRange, [type]: value };
    setDateRange(newRange);
    onFilterChange({ dateRange: newRange, sector: selectedSector });
  };

  const handleSectorChange = (value: string) => {
    setSelectedSector(value);
    onFilterChange({ dateRange, sector: value });
  };

  const handleAutoRotateToggle = () => {
    const newValue = !autoRotate;
    setAutoRotate(newValue);
    onAutoRotateChange(newValue);
  };

  const handleSuspiciousToggle = () => {
    const newValue = !highlightSuspicious;
    setHighlightSuspicious(newValue);
    onHighlightSuspiciousChange(newValue);
  };

  const sectors = [
    { value: '', label: 'Visi sektoriai' },
    { value: 'Švietimas', label: 'Švietimas' },
    { value: 'Sveikatos apsauga', label: 'Sveikatos apsauga' },
    { value: 'Socialinė apsauga', label: 'Socialinė apsauga' },
    { value: 'Krašto apsauga', label: 'Krašto apsauga' },
    { value: 'Transportas', label: 'Transportas' },
    { value: 'Aplinkos apsauga', label: 'Aplinkos apsauga' },
    { value: 'Kultūra', label: 'Kultūra' }
  ];

  const layouts = [
    { value: 'breadthfirst', label: 'Hierarchinis' },
    { value: 'concentric', label: 'Apskritiminis' },
    { value: 'cose', label: 'Jėgų valdomas' },
    { value: 'grid', label: 'Tinklelis' }
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ 
        opacity: 1, 
        y: 0,
        height: isExpanded ? 'auto' : '60px',
        width: isExpanded ? '320px' : '60px'
      }}
      transition={{ duration: 0.3 }}
      className="absolute top-6 right-6 bg-glass-dark/80 backdrop-blur-md rounded-xl border border-glass-light/20 hover:shadow-neon-blue transition-all duration-300 overflow-hidden"
    >
      <div className="flex items-center justify-between p-4 border-b border-glass-light/10">
        <motion.h3 
          className="text-lg font-semibold text-transparent bg-clip-text bg-gradient-to-r from-neon-blue to-neon-purple"
          initial={{ opacity: 0 }}
          animate={{ opacity: isExpanded ? 1 : 0 }}
          transition={{ delay: 0.2 }}
        >
          Vizualizacijos kontrolė
        </motion.h3>
        
        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={() => setIsExpanded(!isExpanded)}
          className="w-8 h-8 flex items-center justify-center rounded-full bg-glass-light/10 hover:bg-glass-light/20 text-white transition-colors"
        >
          {isExpanded ? '−' : '+'}
        </motion.button>
      </div>
      
      {isExpanded && (
        <div className="p-4 space-y-6">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="space-y-2"
          >
            <label className="block text-sm font-medium text-gray-300 mb-2 flex items-center">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2 text-neon-blue" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              Datos intervalas
            </label>
            <div className="grid grid-cols-2 gap-2">
              <div className="relative">
                <input
                  type="date"
                  className="w-full bg-glass-dark border border-glass-light/20 rounded-lg px-4 py-2.5 text-white text-sm transition-all duration-300 hover:border-neon-blue focus:border-neon-blue focus:ring-2 focus:ring-neon-blue/20 outline-none"
                  value={dateRange.start}
                  onChange={(e) => handleDateChange('start', e.target.value)}
                  placeholder="Nuo"
                />
                <div className="absolute inset-0 pointer-events-none rounded-lg bg-gradient-to-r from-transparent to-neon-blue/10 opacity-50"></div>
              </div>
              <div className="relative">
                <input
                  type="date"
                  className="w-full bg-glass-dark border border-glass-light/20 rounded-lg px-4 py-2.5 text-white text-sm transition-all duration-300 hover:border-neon-blue focus:border-neon-blue focus:ring-2 focus:ring-neon-blue/20 outline-none"
                  value={dateRange.end}
                  onChange={(e) => handleDateChange('end', e.target.value)}
                  placeholder="Iki"
                />
                <div className="absolute inset-0 pointer-events-none rounded-lg bg-gradient-to-r from-transparent to-neon-blue/10 opacity-50"></div>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="space-y-2"
          >
            <label className="block text-sm font-medium text-gray-300 mb-2 flex items-center">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2 text-neon-purple" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
              Sektorius
            </label>
            <div className="relative">
              <select
                className="w-full appearance-none bg-glass-dark border border-glass-light/20 rounded-lg px-4 py-2.5 text-white text-sm transition-all duration-300 hover:border-neon-purple focus:border-neon-purple focus:ring-2 focus:ring-neon-purple/20 outline-none"
                value={selectedSector}
                onChange={(e) => handleSectorChange(e.target.value)}
              >
                {sectors.map(sector => (
                  <option key={sector.value} value={sector.value}>{sector.label}</option>
                ))}
              </select>
              <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                <svg className="w-4 h-4 text-neon-purple" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path>
                </svg>
              </div>
              <div className="absolute inset-0 pointer-events-none rounded-lg bg-gradient-to-r from-transparent to-neon-purple/10 opacity-50"></div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="space-y-2"
          >
            <label className="block text-sm font-medium text-gray-300 mb-2 flex items-center">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2 text-neon-green" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z" />
              </svg>
              Išdėstymas
            </label>
            <div className="relative">
              <select
                className="w-full appearance-none bg-glass-dark border border-glass-light/20 rounded-lg px-4 py-2.5 text-white text-sm transition-all duration-300 hover:border-neon-green focus:border-neon-green focus:ring-2 focus:ring-neon-green/20 outline-none"
                onChange={(e) => onLayoutChange(e.target.value)}
              >
                {layouts.map(layout => (
                  <option key={layout.value} value={layout.value}>{layout.label}</option>
                ))}
              </select>
              <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                <svg className="w-4 h-4 text-neon-green" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path>
                </svg>
              </div>
              <div className="absolute inset-0 pointer-events-none rounded-lg bg-gradient-to-r from-transparent to-neon-green/10 opacity-50"></div>
            </div>
          </motion.div>

          <div className="space-y-4 pt-2">
            <motion.div 
              className="flex items-center justify-between"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
            >
              <label className="text-sm font-medium text-gray-300 flex items-center">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2 text-neon-blue" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Automatinis sukimas
              </label>
              <motion.button
                className={`relative w-12 h-6 rounded-full transition-colors duration-300 ${
                  autoRotate ? 'bg-neon-blue shadow-neon-blue' : 'bg-glass-light/20'
                }`}
                onClick={handleAutoRotateToggle}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <motion.div
                  className="absolute w-4 h-4 bg-white rounded-full top-1"
                  initial={false}
                  animate={{
                    left: autoRotate ? '26px' : '6px',
                    backgroundColor: autoRotate ? '#ffffff' : '#a0aec0'
                  }}
                  transition={{ type: "spring", stiffness: 500, damping: 30 }}
                />
              </motion.button>
            </motion.div>

            <motion.div 
              className="flex items-center justify-between"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7 }}
            >
              <label className="text-sm font-medium text-gray-300 flex items-center">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2 text-neon-pink" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                Įtartini sandoriai
              </label>
              <motion.button
                className={`relative w-12 h-6 rounded-full transition-colors duration-300 ${
                  highlightSuspicious ? 'bg-neon-pink shadow-neon-pink' : 'bg-glass-light/20'
                }`}
                onClick={handleSuspiciousToggle}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <motion.div
                  className="absolute w-4 h-4 bg-white rounded-full top-1"
                  initial={false}
                  animate={{
                    left: highlightSuspicious ? '26px' : '6px',
                    backgroundColor: highlightSuspicious ? '#ffffff' : '#a0aec0'
                  }}
                  transition={{ type: "spring", stiffness: 500, damping: 30 }}
                />
              </motion.button>
            </motion.div>
          </div>
          
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8 }}
            className="pt-2"
          >
            <div className="text-xs text-gray-400 text-center">
              Paspauskite ant mazgų, kad pamatytumėte daugiau informacijos
            </div>
          </motion.div>
        </div>
      )}
    </motion.div>
  );
} 