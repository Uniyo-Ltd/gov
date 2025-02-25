import { FilterState, MP, Sector } from '../lib/types';

interface FiltersProps {
  sectors: Sector[];
  mps: MP[];
  filters: FilterState;
  onFilterChange: (filters: FilterState) => void;
}

export default function Filters({ sectors, mps, filters, onFilterChange }: FiltersProps) {
  return (
    <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div>
          <label htmlFor="sector" className="block text-sm font-medium text-gray-700 mb-2">
            Sector
          </label>
          <select
            id="sector"
            className="w-full rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={filters.sector || ''}
            onChange={(e) => onFilterChange({ ...filters, sector: e.target.value ? Number(e.target.value) : undefined })}
          >
            <option value="">All Sectors</option>
            {sectors.map((sector) => (
              <option key={sector.id} value={sector.id}>
                {sector.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="mp" className="block text-sm font-medium text-gray-700 mb-2">
            Member of Parliament
          </label>
          <select
            id="mp"
            className="w-full rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={filters.mp || ''}
            onChange={(e) => onFilterChange({ ...filters, mp: e.target.value ? Number(e.target.value) : undefined })}
          >
            <option value="">All MPs</option>
            {mps.map((mp) => (
              <option key={mp.id} value={mp.id}>
                {mp.name} - {mp.committee}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="startDate" className="block text-sm font-medium text-gray-700 mb-2">
            Start Date
          </label>
          <input
            type="date"
            id="startDate"
            className="w-full rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={filters.startDate || ''}
            onChange={(e) => onFilterChange({ ...filters, startDate: e.target.value || undefined })}
          />
        </div>

        <div>
          <label htmlFor="endDate" className="block text-sm font-medium text-gray-700 mb-2">
            End Date
          </label>
          <input
            type="date"
            id="endDate"
            className="w-full rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={filters.endDate || ''}
            onChange={(e) => onFilterChange({ ...filters, endDate: e.target.value || undefined })}
          />
        </div>
      </div>
    </div>
  );
} 