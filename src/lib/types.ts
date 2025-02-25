export interface MP {
  id: number;
  name: string;
  photoUrl: string;
  committee: string;
}

export interface Transaction {
  id: number;
  amount: number;
  description: string;
  date: string;
  mpId: number;
  goal: string;
  timeline: string;
  company: string;
  sectorId: number;
  subcategoryId: number;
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
  sector?: number;
  mp?: number;
  startDate?: string;
  endDate?: string;
} 