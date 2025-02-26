'use client';

import initSqlJs, { Database } from 'sql.js';
import type { FilterState, MP, Sector, Subcategory, Transaction } from './types';

let db: Database | null = null;
let initPromise: Promise<void> | null = null;

type SqlRow = any[];

/**
 * Initialize the SQLite database using sql.js
 * Handles wasm loading and database file fetching
 */
export async function initDB() {
  if (db) return db;
  if (initPromise) return initPromise.then(() => db);

  initPromise = new Promise(async (resolve, reject) => {
    try {
      console.log('Initializing SQL.js...');
      
      // First try the normal way
      try {
        const SQL = await initSqlJs({
          locateFile: (file) => `/sql-wasm/${file}`
        });
        
        console.log('Fetching database file...');
        const response = await fetch('/database.sqlite');
        
        if (!response.ok) {
          throw new Error(`Failed to fetch database: ${response.status} ${response.statusText}`);
        }
        
        const arrayBuffer = await response.arrayBuffer();
        
        if (!arrayBuffer || arrayBuffer.byteLength === 0) {
          throw new Error('Database file is empty');
        }
        
        const uint8Array = new Uint8Array(arrayBuffer);
        
        console.log(`Creating database instance with ${uint8Array.length} bytes...`);
        db = new SQL.Database(uint8Array);
        console.log('Database initialized successfully');
        resolve();
        return;
      } catch (err) {
        console.error('First initialization approach failed, trying second method:', err);
      }
      
      // Second attempt with direct wasm loading
      const wasmResponse = await fetch('/sql-wasm/sql-wasm.wasm');
      if (!wasmResponse.ok) {
        throw new Error(`Failed to fetch wasm: ${wasmResponse.status}`);
      }
      
      const wasmBinary = new Uint8Array(await wasmResponse.arrayBuffer());
      
      const SQL = await initSqlJs({
        wasmBinary
      });
      
      const dbResponse = await fetch('/database.sqlite');
      if (!dbResponse.ok) {
        throw new Error(`Failed to fetch database: ${dbResponse.status}`);
      }
      
      const dbBinary = new Uint8Array(await dbResponse.arrayBuffer());
      
      db = new SQL.Database(dbBinary);
      console.log('Database initialized successfully (second method)');
      resolve();
    } catch (error) {
      console.error('Failed to initialize database:', error);
      reject(error);
    }
  });

  return initPromise.then(() => db);
}

/**
 * Get all MPs from the database
 */
export function getMPs(): MP[] {
  if (!db) throw new Error('Database not initialized');

  try {
    console.log('Fetching MPs...');
    const result = db.exec("SELECT id, name, photo_url, committee FROM mps ORDER BY name");

    if (!result[0]) {
      console.log('No MPs found in database');
      return [];
    }

    const mps = result[0].values.map((row: SqlRow) => ({
      id: row[0] as number,
      name: row[1] as string,
      photo_url: row[2] as string,
      committee: row[3] as string
    }));
    console.log(`Found ${mps.length} MPs`);
    return mps;
  } catch (error) {
    console.error('Failed to fetch MPs:', error);
    return [];
  }
}

/**
 * Get all sectors with total spending amounts
 */
export function getSectors(): Sector[] {
  if (!db) throw new Error('Database not initialized');
  
  try {
    const result = db.exec(`
      SELECT s.id, s.name, COALESCE(SUM(t.amount), 0) as total_spent
      FROM sectors s
      LEFT JOIN transactions t ON s.id = t.sector_id
      GROUP BY s.id, s.name
      ORDER BY total_spent DESC
    `);
    
    if (!result[0]) {
      return [];
    }
    
    return result[0].values.map((row: SqlRow) => ({
      id: row[0] as number,
      name: row[1] as string,
      totalSpent: row[2] as number
    }));
  } catch (error) {
    console.error('Failed to fetch sectors:', error);
    return [];
  }
}

/**
 * Get subcategories for a specific sector
 */
export function getSubcategories(sectorId: number): Subcategory[] {
  if (!db) throw new Error('Database not initialized');
  
  try {
    const result = db.exec(`
      SELECT sc.id, sc.sector_id, sc.name, COALESCE(SUM(t.amount), 0) as total_spent
      FROM subcategories sc
      LEFT JOIN transactions t ON sc.id = t.subcategory_id
      WHERE sc.sector_id = ?
      GROUP BY sc.id, sc.name
      ORDER BY total_spent DESC
    `, [sectorId]);
    
    if (!result[0]) {
      return [];
    }
    
    return result[0].values.map((row: SqlRow) => ({
      id: parseInt(row[0] as string),
      sectorId: parseInt(row[1] as string), 
      name: row[2] as string,
      totalSpent: parseFloat(row[3] as string),
    }));
  } catch (error) {
    console.error(`Failed to fetch subcategories for sector ${sectorId}:`, error);
    return [];
  }
}

/**
 * Get transactions with advanced filtering options
 */
export function getTransactions(filters: FilterState = {}): Transaction[] {
  if (!db) throw new Error('Database not initialized');

  try {
    console.log('Fetching transactions with filters:', filters);
    
    // Build query with filters
    let query = `
      SELECT t.id, t.amount, t.description, t.date,
             m.id as mp_id, m.name as mp_name, t.goal, t.timeline,
             t.company, t.sector, t.subcategory
      FROM transactions t
      JOIN mps m ON t.mp_id = m.id
      WHERE 1=1
    `;
    
    const params: any[] = [];
    
    // Apply filters
    if (filters.mp) {
      query += ` AND m.id = ?`;
      params.push(filters.mp);
    }
    
    if (filters.sector) {
      query += ` AND t.sector_id = ?`;
      params.push(filters.sector);
    }
    
    if (filters.startDate) {
      query += ` AND t.date >= ?`;
      params.push(filters.startDate);
    }
    
    if (filters.endDate) {
      query += ` AND t.date <= ?`;
      params.push(filters.endDate);
    }
    
    if (filters.minAmount) {
      query += ` AND t.amount >= ?`;
      params.push(filters.minAmount);
    }
    
    if (filters.maxAmount) {
      query += ` AND t.amount <= ?`;
      params.push(filters.maxAmount);
    }
    
    query += ` ORDER BY t.date DESC`;
    
    const result = db.exec(query, params);

    if (!result[0]) {
      console.log('No transactions found for the given filters');
      return [];
    }

    const transactions = result[0].values.map((row: SqlRow) => ({
      id: row[0] as number,
      amount: row[1] as number,
      description: row[2] as string,
      date: row[3] as string,
      mp: {
        id: row[4] as number,
        name: row[5] as string
      },
      mp_name: row[5] as string,
      goal: row[6] as string,
      timeline: row[7] as string,
      company: row[8] as string,
      sector: row[9] as string,
      subcategory: row[10] as string
    }));
    
    console.log(`Found ${transactions.length} transactions for the given filters`);
    return transactions;
  } catch (error) {
    console.error('Failed to fetch transactions:', error);
    return [];
  }
}

/**
 * Get high-value transactions (top 5% by amount)
 */
export function getHighValueTransactions(): Transaction[] {
  if (!db) throw new Error('Database not initialized');
  
  try {
    // Get transactions sorted by amount (descending) and select top 5%
    const countResult = db.exec('SELECT COUNT(*) FROM transactions');
    const totalCount = countResult[0].values[0][0] as number;
    const limit = Math.max(Math.ceil(totalCount * 0.05), 1); // At least 1 transaction
    
    const result = db.exec(`
      SELECT t.id, t.amount, t.description, t.date,
             m.id as mp_id, m.name as mp_name, t.goal, t.timeline,
             t.company, t.sector, t.subcategory
      FROM transactions t
      JOIN mps m ON t.mp_id = m.id
      ORDER BY t.amount DESC
      LIMIT ?
    `, [limit]);
    
    if (!result[0]) {
      return [];
    }
    
    return result[0].values.map((row: SqlRow) => ({
      id: row[0] as number,
      amount: row[1] as number,
      description: row[2] as string,
      date: row[3] as string,
      mp: {
        id: row[4] as number,
        name: row[5] as string
      },
      mp_name: row[5] as string,
      goal: row[6] as string,
      timeline: row[7] as string,
      company: row[8] as string,
      sector: row[9] as string,
      subcategory: row[10] as string
    }));
  } catch (error) {
    console.error('Failed to fetch high-value transactions:', error);
    return [];
  }
}

/**
 * Get MPs with frequent interactions with the same company
 */
export function getFrequentCompanyInteractions(minTransactions: number = 3): Record<string, {company: string, count: number}[]> {
  if (!db) throw new Error('Database not initialized');
  
  try {
    const result = db.exec(`
      SELECT m.name as mp_name, t.company, COUNT(*) as transaction_count
      FROM transactions t
      JOIN mps m ON t.mp_id = m.id
      GROUP BY m.name, t.company
      HAVING COUNT(*) >= ?
      ORDER BY transaction_count DESC
    `, [minTransactions]);
    
    if (!result[0]) {
      return {};
    }
    
    const interactions: Record<string, {company: string, count: number}[]> = {};
    
    result[0].values.forEach((row: SqlRow) => {
      const mpName = row[0] as string;
      const company = row[1] as string;
      const count = row[2] as number;
      
      if (!interactions[mpName]) {
        interactions[mpName] = [];
      }
      
      interactions[mpName].push({ company, count });
    });
    
    return interactions;
  } catch (error) {
    console.error('Failed to fetch frequent company interactions:', error);
    return {};
  }
}

/**
 * Get unusual spending patterns (MPs with unusually high monthly spending)
 */
export function getUnusualSpendingPatterns(): Array<{mp: string, month: string, amount: number, z_score: number}> {
  if (!db) throw new Error('Database not initialized');
  
  try {
    // This would normally be a complex statistical query,
    // but for simplicity we'll detect months with spending above 2x the MP's average
    const result = db.exec(`
      WITH monthly_spending AS (
        SELECT 
          m.name as mp_name,
          strftime('%Y-%m', t.date) as month,
          SUM(t.amount) as monthly_amount
        FROM transactions t
        JOIN mps m ON t.mp_id = m.id
        GROUP BY m.name, strftime('%Y-%m', t.date)
      ),
      mp_stats AS (
        SELECT 
          mp_name,
          AVG(monthly_amount) as avg_spending,
          STDEV(monthly_amount) as std_dev
        FROM monthly_spending
        GROUP BY mp_name
        HAVING COUNT(*) >= 2 AND std_dev > 0
      )
      SELECT 
        ms.mp_name,
        ms.month,
        ms.monthly_amount,
        (ms.monthly_amount - mp.avg_spending) / mp.std_dev as z_score
      FROM monthly_spending ms
      JOIN mp_stats mp ON ms.mp_name = mp.mp_name
      WHERE ABS((ms.monthly_amount - mp.avg_spending) / mp.std_dev) > 2
      ORDER BY ABS((ms.monthly_amount - mp.avg_spending) / mp.std_dev) DESC
    `);
    
    if (!result[0]) {
      return [];
    }
    
    return result[0].values.map((row: SqlRow) => ({
      mp: row[0] as string,
      month: row[1] as string,
      amount: row[2] as number,
      z_score: row[3] as number
    }));
  } catch (error) {
    console.error('Failed to fetch unusual spending patterns:', error);
    // For compatibility with SQLite versions that don't have STDEV function,
    // we'll return an empty array if the query fails
    return [];
  }
}

/**
 * Get suspicious relationships between MPs and companies
 * (Companies that received money from multiple MPs in the same committee)
 */
export function getSuspiciousRelationships(): Array<{company: string, committees: string[], mp_count: number}> {
  if (!db) throw new Error('Database not initialized');
  
  try {
    const result = db.exec(`
      WITH company_mps AS (
        SELECT 
          t.company,
          COUNT(DISTINCT m.id) as mp_count,
          GROUP_CONCAT(DISTINCT m.committee) as committees
        FROM transactions t
        JOIN mps m ON t.mp_id = m.id
        GROUP BY t.company
        HAVING mp_count >= 2
      )
      SELECT company, committees, mp_count
      FROM company_mps
      ORDER BY mp_count DESC
    `);
    
    if (!result[0]) {
      return [];
    }
    
    return result[0].values.map((row: SqlRow) => {
      const committees = (row[1] as string).split(',').filter(Boolean);
      return {
        company: row[0] as string,
        committees,
        mp_count: row[2] as number
      };
    });
  } catch (error) {
    console.error('Failed to fetch suspicious relationships:', error);
    return [];
  }
}