import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Get the current file's directory
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// SVG placeholder for the application screenshot
const svgContent = `<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#040613" />
      <stop offset="50%" stop-color="#060818" />
      <stop offset="100%" stop-color="#040613" />
    </linearGradient>
    <linearGradient id="title" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#00f0ff" />
      <stop offset="50%" stop-color="#ff10f0" />
      <stop offset="100%" stop-color="#0fff50" />
    </linearGradient>
    <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="10" result="blur" />
      <feMerge>
        <feMergeNode in="blur" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
  </defs>
  
  <!-- Background -->
  <rect width="100%" height="100%" fill="url(#bg)" />
  <rect width="100%" height="100%" fill="url(#bg)" opacity="0.4" />
  
  <!-- Grid pattern -->
  <path d="M0 0 L1200 0 L1200 630 L0 630 Z" fill="none" stroke="rgba(255,255,255,0.05)" stroke-width="1" stroke-dasharray="20,20" />
  <path d="M0 0 L1200 630" fill="none" stroke="rgba(255,255,255,0.05)" stroke-width="1" stroke-dasharray="20,20" />
  <path d="M1200 0 L0 630" fill="none" stroke="rgba(255,255,255,0.05)" stroke-width="1" stroke-dasharray="20,20" />
  
  <!-- Title -->
  <text x="600" y="100" font-family="Arial, sans-serif" font-size="48" font-weight="bold" text-anchor="middle" fill="url(#title)" filter="url(#glow)">
    Lietuvos mokesčių skaidrumas
  </text>
  <text x="600" y="160" font-family="Arial, sans-serif" font-size="28" text-anchor="middle" fill="#FFFFFF" opacity="0.8">
    Vyriausybės išlaidų stebėsena
  </text>
  
  <!-- Visualization elements -->
  <!-- Center node - President -->
  <circle cx="600" cy="300" r="40" fill="rgba(138, 43, 226, 0.8)" stroke="#FFFFFF" stroke-width="2" />
  <text x="600" y="305" font-family="Arial, sans-serif" font-size="12" text-anchor="middle" fill="#FFFFFF">Prezidentas</text>
  
  <!-- MP Nodes -->
  <g>
    <!-- Create 8 MPs in a circle around the president -->
    ${Array.from({length: 8}).map((_, i) => {
      const angle = (i * Math.PI * 2) / 8;
      const x = 600 + Math.cos(angle) * 150;
      const y = 300 + Math.sin(angle) * 150;
      return `
        <circle cx="${x}" cy="${y}" r="25" fill="rgba(255, 16, 240, 0.8)" stroke="#FFFFFF" stroke-width="1" />
        <text x="${x}" y="${y}" font-family="Arial, sans-serif" font-size="10" text-anchor="middle" fill="#FFFFFF">MP ${i+1}</text>
        <line x1="600" y1="300" x2="${x}" y2="${y}" stroke="rgba(255, 255, 255, 0.3)" stroke-width="2" />
      `;
    }).join('')}
  </g>
  
  <!-- Company Nodes -->
  <g>
    <!-- Create 16 companies in an outer circle -->
    ${Array.from({length: 16}).map((_, i) => {
      const angle = (i * Math.PI * 2) / 16;
      const x = 600 + Math.cos(angle) * 250;
      const y = 300 + Math.sin(angle) * 250;
      return `
        <rect x="${x-15}" y="${y-15}" width="30" height="30" fill="rgba(15, 255, 80, 0.8)" stroke="#FFFFFF" stroke-width="1" />
        <text x="${x}" y="${y}" font-family="Arial, sans-serif" font-size="8" text-anchor="middle" fill="#FFFFFF">Co ${i+1}</text>
      `;
    }).join('')}
  </g>
  
  <!-- Stats Panel -->
  <rect x="50" y="480" width="300" height="100" rx="10" fill="rgba(0, 0, 0, 0.3)" stroke="rgba(255, 255, 255, 0.1)" stroke-width="1" />
  <text x="70" y="510" font-family="Arial, sans-serif" font-size="16" fill="#00f0ff">Statistika</text>
  <text x="70" y="540" font-family="Arial, sans-serif" font-size="14" fill="#FFFFFF">Bendra suma: €1,245,789</text>
  <text x="70" y="560" font-family="Arial, sans-serif" font-size="14" fill="#FFFFFF">Transakcijų skaičius: 452</text>
  
  <!-- Filter Panel -->
  <rect x="850" y="480" width="300" height="100" rx="10" fill="rgba(0, 0, 0, 0.3)" stroke="rgba(255, 255, 255, 0.1)" stroke-width="1" />
  <text x="870" y="510" font-family="Arial, sans-serif" font-size="16" fill="#ff10f0">Filtrai</text>
  <text x="870" y="540" font-family="Arial, sans-serif" font-size="14" fill="#FFFFFF">Sektorius: Visi</text>
  <text x="870" y="560" font-family="Arial, sans-serif" font-size="14" fill="#FFFFFF">Laikotarpis: 2023-2024</text>
</svg>`;

// Ensure public directory exists
const publicDir = path.join(path.dirname(__dirname), 'public');
if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir);
}

// Write SVG file
fs.writeFileSync(path.join(publicDir, 'screenshot.svg'), svgContent);

// For PNG compatibility in README, also save as screenshot.png
fs.writeFileSync(path.join(publicDir, 'screenshot.png'), svgContent);

console.log('Created placeholder screenshot.svg in public directory');
console.log('Also created screenshot.png for README compatibility (note: this is not a real PNG, just renamed SVG)'); 