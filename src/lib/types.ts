export interface MP {
  id: number;
  name: string;
  photo_url: string;
  photoUrl?: string;
  committee: string;
}

export interface Transaction {
  id: number;
  amount: number;
  description: string;
  date: string;
  
  mpId?: number;
  sectorId?: number;
  subcategoryId?: number;
  
  mp_name?: string;
  mpName?: string;
  goal?: string;
  timeline?: string;
  company?: string;
  sector?: string;
  subcategory?: string;
}

export interface Sector {
  id: number;
  name: string;
  totalSpent: number;
}

export interface Subcategory {
  id: number;
  sectorId: number;
  name: string;
  totalSpent: number;
}

export interface FilterState {
  mp?: number | null;
  sector?: number | null;
  startDate?: string | null;
  endDate?: string | null;
  minAmount?: number | null;
  maxAmount?: number | null;
  mpIds?: number[];
  sectorIds?: number[];
  suspicious?: boolean;
} 