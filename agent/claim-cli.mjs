#!/usr/bin/env node
import checkClaim from '../public/mp-directory/claim-checker.js';
import { verifySources } from './verify-sources.mjs';

const input = await new Promise((resolveInput, reject) => {
  let data = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', chunk => { data += chunk; if (data.length > 4096) reject(new Error('input too large')); });
  process.stdin.on('end', () => resolveInput(data));
  process.stdin.on('error', reject);
});
try {
  const { question, memberId, verifySources: shouldVerify } = JSON.parse(input);
  const claim = checkClaim({ question, memberId });
  const result = shouldVerify === true && claim?.status === 'checked'
    ? await verifySources(claim)
    : claim;
  process.stdout.write(JSON.stringify(result));
} catch {
  process.exitCode = 1;
}
