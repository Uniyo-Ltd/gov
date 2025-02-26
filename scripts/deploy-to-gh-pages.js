// This script is used by CI/CD systems to deploy to GitHub Pages
// It's an alternative to the gh-pages npm package for environments where that doesn't work well

import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

// Function to ensure a directory exists
function ensureDirectoryExists(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

// Main deploy function
async function deployToGitHubPages() {
  try {
    console.log('🚀 Starting deployment to GitHub Pages...');
    
    // Ensure out directory exists (should exist after build)
    const outDir = path.resolve(process.cwd(), 'out');
    if (!fs.existsSync(outDir)) {
      throw new Error('Build directory "out" not found. Run "npm run build" first.');
    }
    
    // Create .nojekyll file to prevent GitHub Pages from using Jekyll
    const nojekyllPath = path.join(outDir, '.nojekyll');
    fs.writeFileSync(nojekyllPath, '');
    console.log('✅ Created .nojekyll file');
    
    // Get the GitHub repository URL from git config
    const remoteUrl = execSync('git config --get remote.origin.url').toString().trim();
    console.log(`📡 Deploying to repository: ${remoteUrl}`);
    
    // Get the current branch name
    const currentBranch = execSync('git rev-parse --abbrev-ref HEAD').toString().trim();
    console.log(`🌿 Current branch: ${currentBranch}`);
    
    // Set up Git in the out directory
    const commands = [
      'git init',
      'git config user.name "GitHub Actions"',
      'git config user.email "actions@github.com"',
      'git add .',
      'git commit -m "Deploy to GitHub Pages"',
      // Force push to the gh-pages branch
      `git push --force ${remoteUrl} HEAD:gh-pages`
    ];
    
    // Execute each command in the out directory
    for (const command of commands) {
      console.log(`🔄 Running: ${command}`);
      execSync(command, { cwd: outDir, stdio: 'inherit' });
    }
    
    console.log('✨ Deployment successful!');
  } catch (error) {
    console.error('❌ Deployment failed:', error);
    process.exit(1);
  }
}

// Run the deployment
deployToGitHubPages(); 