'use client';

import initSqlJs, { Database } from 'sql.js';
import type { MP, Sector, Subcategory, Transaction } from './types';

let db: Database | null = null;
let initPromise: Promise<void> | null = null;

type SqlRow = any[];

export async function initDB() {
  if (db) return db;

  try {
    console.log('Initializing SQL.js...');
    const SQL = await initSqlJs({
      locateFile: (file: string) => `/sql-wasm/${file}`
    });

    console.log('Fetching database file...');
    const response = await fetch('/database.sqlite');
    const arrayBuffer = await response.arrayBuffer();
    const uint8Array = new Uint8Array(arrayBuffer);

    console.log('Creating database instance...');
    db = new SQL.Database(uint8Array);
    console.log('Database initialized successfully');
    return db;
  } catch (error) {
    console.error('Failed to initialize database:', error);
    throw error;
  }
}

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
    throw error;
  }
}

export function getSectors(): Sector[] {
  if (!db) throw new Error('Database not initialized');
  const result = db.exec(`
    SELECT s.id, s.name, COALESCE(SUM(t.amount), 0) as total_spent
    FROM sectors s
    LEFT JOIN transactions t ON s.id = t.sector_id
    GROUP BY s.id, s.name
    ORDER BY total_spent DESC
  `);
  return result[0].values.map((row: number[]) => ({
    id: row[0],
    name: row[1],
    totalSpent: row[2] 
  }));
}

export function getSubcategories(sectorId: number): Subcategory[] {
  if (!db) throw new Error('Database not initialized');
  const result = db.exec(`
    SELECT sc.id, sc.sector_id, sc.name, COALESCE(SUM(t.amount), 0) as total_spent
    FROM subcategories sc
    LEFT JOIN transactions t ON sc.id = t.subcategory_id
    WHERE sc.sector_id = ?
    GROUP BY sc.id, sc.name
    ORDER BY total_spent DESC
  `, [sectorId]);
  return result[0].values.map((row: string[]) => ({
    id: parseInt(row[0]),
    sectorId: parseInt(row[1]), 
    name: row[2],
    totalSpent: parseFloat(row[3]),
  }));
}

export function getTransactions(): Transaction[] {
  if (!db) throw new Error('Database not initialized');

  try {
    console.log('Fetching transactions...');
    const result = db.exec(`
      SELECT t.id, t.amount, t.description, t.date,
             m.name as mp_name, t.goal, t.timeline,
             t.company, t.sector, t.subcategory
      FROM transactions t
      JOIN mps m ON t.mp_id = m.id
      ORDER BY t.date DESC
    `);

    if (!result[0]) {
      console.log('No transactions found in database');
      return [];
    }

    const transactions = result[0].values.map((row: SqlRow) => ({
      id: row[0] as number,
      amount: row[1] as number,
      description: row[2] as string,
      date: row[3] as string,
      mpName: row[4] as string,
      goal: row[5] as string,
      timeline: row[6] as string,
      company: row[7] as string,
      sector: row[8] as string,
      subcategory: row[9] as string
    }));
    console.log(`Found ${transactions.length} transactions`);
    return transactions;
  } catch (error) {
    console.error('Failed to fetch transactions:', error);
    throw error;
  }
}

export function getTransactionsByMP(mpId: number): Transaction[] {
  if (!db) throw new Error('Database not initialized');

  try {
    console.log(`Fetching transactions for MP ${mpId}...`);
    const result = db.exec(`
      SELECT t.id, t.amount, t.description, t.date,
             m.name as mp_name, t.goal, t.timeline,
             t.company, t.sector, t.subcategory
      FROM transactions t
      JOIN mps m ON t.mp_id = m.id
      WHERE m.id = ?
      ORDER BY t.date DESC
    `, [mpId]);

    if (!result[0]) {
      console.log(`No transactions found for MP ${mpId}`);
      return [];
    }

    const transactions = result[0].values.map((row: SqlRow) => ({
      id: row[0] as number,
      amount: row[1] as number,
      description: row[2] as string,
      date: row[3] as string,
      mpName: row[4] as string,
      goal: row[5] as string,
      timeline: row[6] as string,
      company: row[7] as string,
      sector: row[8] as string,
      subcategory: row[9] as string
    }));
    console.log(`Found ${transactions.length} transactions for MP ${mpId}`);
    return transactions;
  } catch (error) {
    console.error(`Failed to fetch transactions for MP ${mpId}:`, error);
    throw error;
  }
}

export function getTransactionsBySector(sector: string): Transaction[] {
  if (!db) throw new Error('Database not initialized');

  try {
    console.log(`Fetching transactions for sector "${sector}"...`);
    const result = db.exec(`
      SELECT t.id, t.amount, t.description, t.date,
             m.name as mp_name, t.goal, t.timeline,
             t.company, t.sector, t.subcategory
      FROM transactions t
      JOIN mps m ON t.mp_id = m.id
      WHERE t.sector = ?
      ORDER BY t.date DESC
    `, [sector]);

    if (!result[0]) {
      console.log(`No transactions found for sector "${sector}"`);
      return [];
    }

    const transactions = result[0].values.map((row: SqlRow) => ({
      id: row[0] as number,
      amount: row[1] as number,
      description: row[2] as string,
      date: row[3] as string,
      mpName: row[4] as string,
      goal: row[5] as string,
      timeline: row[6] as string,
      company: row[7] as string,
      sector: row[8] as string,
      subcategory: row[9] as string
    }));
    console.log(`Found ${transactions.length} transactions for sector "${sector}"`);
    return transactions;
  } catch (error) {
    console.error(`Failed to fetch transactions for sector "${sector}":`, error);
    throw error;
  }
} 