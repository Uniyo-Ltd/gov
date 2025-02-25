import { createWriteStream, mkdirSync } from 'fs';
import { get } from 'https';
import { join } from 'path';

const SQL_WASM_FILES = [
  'sql-wasm.wasm',
  'sql-wasm.js',
];

const SQL_WASM_BASE_URL = 'https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.8.0';
const PUBLIC_DIR = join(process.cwd(), 'public', 'sql.js');

// Create the directory if it doesn't exist
mkdirSync(PUBLIC_DIR, { recursive: true });

SQL_WASM_FILES.forEach(file => {
  const url = `${SQL_WASM_BASE_URL}/${file}`;
  const dest = join(PUBLIC_DIR, file);
  
  get(url, (response) => {
    const fileStream = createWriteStream(dest);
    response.pipe(fileStream);
    
    fileStream.on('finish', () => {
      console.log(`Downloaded ${file}`);
    });
  }).on('error', (err) => {
    console.error(`Error downloading ${file}:`, err);
  });
}); 