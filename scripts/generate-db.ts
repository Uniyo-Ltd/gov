import { promises as fs } from 'fs';
import { dirname, join } from 'path';
import sqlite3 from 'sqlite3';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

interface MP {
  name: string;
  photoUrl: string;
  committee: string;
}

interface Transaction {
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

async function generateDatabase() {
  console.log('Starting database generation...');
  
  try {
    // Read scraped data
    const mpsData = await fs.readFile(join(__dirname, '../data/scraped-mps.json'), 'utf-8');
    const transactionsData = await fs.readFile(join(__dirname, '../data/scraped-transactions.json'), 'utf-8');
    
    const mps: MP[] = JSON.parse(mpsData);
    const transactions: Transaction[] = JSON.parse(transactionsData);
    
    // Create new SQLite database
    const dbPath = join(__dirname, '../public/database.sqlite');
    const db = new sqlite3.Database(dbPath);
    
    // Create tables
    db.serialize(() => {
      // Drop existing tables if they exist
      db.run(`DROP TABLE IF EXISTS transactions`);
      db.run(`DROP TABLE IF EXISTS mps`);
      
      // MPs table
      db.run(`
        CREATE TABLE mps (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          photo_url TEXT,
          committee TEXT
        )
      `);
      
      // Transactions table
      db.run(`
        CREATE TABLE transactions (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          amount REAL NOT NULL,
          description TEXT,
          date TEXT NOT NULL,
          mp_id INTEGER NOT NULL,
          goal TEXT,
          timeline TEXT,
          company TEXT NOT NULL,
          sector TEXT NOT NULL,
          subcategory TEXT,
          FOREIGN KEY (mp_id) REFERENCES mps (id)
        )
      `);
      
      // Insert MPs
      const insertMP = db.prepare('INSERT INTO mps (name, photo_url, committee) VALUES (?, ?, ?)');
      for (const mp of mps) {
        insertMP.run([
          mp.name, 
          mp.photoUrl || null, 
          mp.committee || null
        ]);
      }
      insertMP.finalize();
      
      // Insert Transactions
      const insertTransaction = db.prepare(`
        INSERT INTO transactions (
          amount, description, date, mp_id, goal, timeline, company, sector, subcategory
        ) 
        SELECT ?, ?, ?, mps.id, ?, ?, ?, ?, ?
        FROM mps 
        WHERE mps.name = ?
      `);
      
      for (const t of transactions) {
        insertTransaction.run([
          t.amount,
          t.description || '',
          t.date,
          t.goal || '',
          t.timeline || '',
          t.company,
          t.sector,
          t.subcategory || '',
          t.mpName
        ]);
      }
      insertTransaction.finalize();
    });
    
    // Close database
    db.close((err) => {
      if (err) {
        console.error('Error closing database:', err);
        process.exit(1);
      }
      console.log('Database generated successfully');
      process.exit(0);
    });
    
  } catch (error) {
    console.error('Failed to generate database:', error);
    process.exit(1);
  }
}

generateDatabase(); 