declare module 'sql.js' {
  export interface Database {
    exec(sql: string, params?: any[]): Array<{
      columns: string[];
      values: any[][];
    }>;
    close(): void;
  }

  export interface SqlJsStatic {
    Database: {
      new (data?: Uint8Array): Database;
    };
  }

  export default function initSqlJs(config: {
    locateFile: (file: string) => string;
  }): Promise<SqlJsStatic>;
}

export interface MP {
  id: number;
  name: string;
  photo_url: string;
  committee: string;
}

export interface Transaction {
  id: number;
  amount: number;
  description: string;
  date: string;
  mpName: string;
  goal: string;
  timeline: string;
  company: string;
  sector: string;
  subcategory: string;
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
  sector?: string;
  mpId?: number;
  startDate?: string;
  endDate?: string;
  minAmount?: number;
  maxAmount?: number;
}

export type SqlRow = [number, string, string, string, string, string, string, string, string, string]; 