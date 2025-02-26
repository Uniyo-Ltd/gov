'use client';

import { FilterState, MP, Sector } from '@/lib/types';
import { motion } from 'framer-motion';
import { useState } from 'react';

interface FilterPanelProps {
  filters: FilterState;
  onFilterChange: (name: string, value: any) => void;
  onClearFilters: () => void;
  mps: MP[];
  sectors: Sector[];
}

export default function FilterPanel({
  filters,
  onFilterChange,
  onClearFilters,
  mps,
  sectors,
}: FilterPanelProps) {
  const [expanded, setExpanded] = useState(false);
  const [dateRangeOpen, setDateRangeOpen] = useState(false);
  const [amountRangeOpen, setAmountRangeOpen] = useState(false);

  const formatCurrency = (amount: number | null) => {
    if (amount === null) return '';
    return new Intl.NumberFormat('lt-LT', {
      style: 'currency',
      currency: 'EUR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <motion.div
      className="lt-card w-full mb-6"
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <div className="p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row gap-3 flex-1">
          {/* MP Filter */}
          <div className="relative flex-1 min-w-[200px]">
            <label htmlFor="mp-filter" className="lt-label text-gray-300 mb-1">
              Seimo narys
            </label>
            <select
              id="mp-filter"
              className="lt-input w-full bg-gray-700 text-white"
              value={filters.mp || ''}
              onChange={(e) =>
                onFilterChange(
                  'mp',
                  e.target.value ? parseInt(e.target.value) : null
                )
              }
            >
              <option value="">Visi Seimo nariai</option>
              {mps.map((mp) => (
                <option key={mp.id} value={mp.id}>
                  {mp.name}
                </option>
              ))}
            </select>
          </div>

          {/* Sector Filter */}
          <div className="relative flex-1 min-w-[200px]">
            <label htmlFor="sector-filter" className="lt-label text-gray-300 mb-1">
              Sektorius
            </label>
            <select
              id="sector-filter"
              className="lt-input w-full bg-gray-700 text-white"
              value={filters.sector || ''}
              onChange={(e) =>
                onFilterChange(
                  'sector',
                  e.target.value ? parseInt(e.target.value) : null
                )
              }
            >
              <option value="">Visi sektoriai</option>
              {sectors.map((sector) => (
                <option key={sector.id} value={sector.id}>
                  {sector.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            className="lt-button-secondary text-sm flex items-center gap-1"
            onClick={() => setExpanded(!expanded)}
          >
            <span>{expanded ? 'Mažiau filtrų' : 'Daugiau filtrų'}</span>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className={`h-4 w-4 transition-transform ${
                expanded ? 'rotate-180' : ''
              }`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 9l-7 7-7-7"
              />
            </svg>
          </button>

          <button
            className="lt-button-accent text-sm"
            onClick={onClearFilters}
          >
            Išvalyti filtrus
          </button>
        </div>
      </div>

      {expanded && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.3 }}
          className="px-4 pb-4 border-t border-gray-700 pt-3"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Date Range */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="lt-label text-gray-300">Data</label>
                <button
                  className="text-lt-blue text-xs"
                  onClick={() => setDateRangeOpen(!dateRangeOpen)}
                >
                  {dateRangeOpen ? 'Uždaryti' : 'Pasirinkti datą'}
                </button>
              </div>

              {dateRangeOpen && (
                <div className="flex flex-col sm:flex-row gap-2 mt-2">
                  <div className="flex-1">
                    <label htmlFor="start-date" className="lt-label text-gray-400 text-xs">
                      Pradžios data
                    </label>
                    <input
                      id="start-date"
                      type="date"
                      className="lt-input w-full"
                      value={filters.startDate || ''}
                      onChange={(e) => onFilterChange('startDate', e.target.value || null)}
                    />
                  </div>
                  <div className="flex-1">
                    <label htmlFor="end-date" className="lt-label text-gray-400 text-xs">
                      Pabaigos data
                    </label>
                    <input
                      id="end-date"
                      type="date"
                      className="lt-input w-full"
                      value={filters.endDate || ''}
                      onChange={(e) => onFilterChange('endDate', e.target.value || null)}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Amount Range */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="lt-label text-gray-300">Suma</label>
                <button
                  className="text-lt-blue text-xs"
                  onClick={() => setAmountRangeOpen(!amountRangeOpen)}
                >
                  {amountRangeOpen ? 'Uždaryti' : 'Pasirinkti sumą'}
                </button>
              </div>

              {amountRangeOpen && (
                <div className="flex flex-col sm:flex-row gap-2 mt-2">
                  <div className="flex-1">
                    <label htmlFor="min-amount" className="lt-label text-gray-400 text-xs">
                      Min. suma
                    </label>
                    <input
                      id="min-amount"
                      type="number"
                      className="lt-input w-full"
                      placeholder="0"
                      value={filters.minAmount || ''}
                      onChange={(e) =>
                        onFilterChange(
                          'minAmount',
                          e.target.value ? parseInt(e.target.value) : null
                        )
                      }
                    />
                  </div>
                  <div className="flex-1">
                    <label htmlFor="max-amount" className="lt-label text-gray-400 text-xs">
                      Maks. suma
                    </label>
                    <input
                      id="max-amount"
                      type="number"
                      className="lt-input w-full"
                      placeholder="1000000"
                      value={filters.maxAmount || ''}
                      onChange={(e) =>
                        onFilterChange(
                          'maxAmount',
                          e.target.value ? parseInt(e.target.value) : null
                        )
                      }
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Active filters summary */}
          <div className="mt-4 flex flex-wrap gap-2">
            {(filters.mp || filters.sector || filters.startDate || filters.endDate || filters.minAmount || filters.maxAmount) && (
              <div className="text-xs text-gray-400 mr-2 mt-1">Aktyvūs filtrai:</div>
            )}
            
            {filters.mp && (
              <span className="px-2 py-1 bg-lt-blue/20 text-lt-blue rounded-full text-xs flex items-center gap-1">
                {mps.find(m => m.id === filters.mp)?.name || 'Seimo narys'}
                <button 
                  className="ml-1"
                  onClick={() => onFilterChange('mp', null)}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </span>
            )}
            
            {filters.sector && (
              <span className="px-2 py-1 bg-lt-green/20 text-lt-green rounded-full text-xs flex items-center gap-1">
                {sectors.find(s => s.id === filters.sector)?.name || 'Sektorius'}
                <button 
                  className="ml-1"
                  onClick={() => onFilterChange('sector', null)}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </span>
            )}
            
            {filters.startDate && (
              <span className="px-2 py-1 bg-lt-yellow/20 text-lt-yellow rounded-full text-xs flex items-center gap-1">
                Nuo: {filters.startDate}
                <button 
                  className="ml-1"
                  onClick={() => onFilterChange('startDate', null)}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </span>
            )}
            
            {filters.endDate && (
              <span className="px-2 py-1 bg-lt-yellow/20 text-lt-yellow rounded-full text-xs flex items-center gap-1">
                Iki: {filters.endDate}
                <button 
                  className="ml-1"
                  onClick={() => onFilterChange('endDate', null)}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </span>
            )}
            
            {filters.minAmount && (
              <span className="px-2 py-1 bg-lt-red/20 text-lt-red rounded-full text-xs flex items-center gap-1">
                Min: {formatCurrency(filters.minAmount)}
                <button 
                  className="ml-1"
                  onClick={() => onFilterChange('minAmount', null)}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </span>
            )}
            
            {filters.maxAmount && (
              <span className="px-2 py-1 bg-lt-red/20 text-lt-red rounded-full text-xs flex items-center gap-1">
                Max: {formatCurrency(filters.maxAmount)}
                <button 
                  className="ml-1"
                  onClick={() => onFilterChange('maxAmount', null)}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </span>
            )}
          </div>
        </motion.div>
      )}
    </motion.div>
  );
} 