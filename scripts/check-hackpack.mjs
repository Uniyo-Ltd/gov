#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = async (file) => { try { return await readFile(path.join(root, file), 'utf8'); } catch { return ''; } };
const args = process.argv.slice(2);
const luxorMode = args.includes('--luxor');
const [readme, agentReadme, code, luxorCode, requirements] = await Promise.all([
  read('README.md'), read('agent/README.md'), read('agent/uagents_chat.py'),
  read('agent/luxor_audit.py'), read('agent/requirements.txt'),
]);
const concrete = [];
const missing = [];
const proof = (condition, yes, no) => (condition ? concrete : missing).push(condition ? yes : no);
const links = (text) => [...text.matchAll(/https:\/\/[^\s)"'<>]+/g)].map((match) => match[0].replace(/[.,;]+$/, ''));
const badges = (text) => ['innovationlab', 'hackathon'].filter((name) =>
  new RegExp(`https://img\\.shields\\.io/badge/${name}-`, 'i').test(text));
for (const [label, text] of [['Root README', readme], ['Agent README', agentReadme]]) {
  for (const name of ['innovationlab', 'hackathon']) {
    proof(badges(text).includes(name), `${label} includes the ${name} badge.`, `Add the unique ${name} badge to ${label}.`);
  }
}
proof(/npm ci/.test(readme) && /pip install -r agent\/requirements/.test(readme) && /Clone and run locally/.test(readme),
  'Root README documents clone/setup commands.', 'Document clone and reproducible setup in root README.');
const videoUrl = (url) => /^https:\/\/(www\.)?(youtube\.com|youtu\.be|vimeo\.com)\/.+/i.test(url);
proof(/(?:3|4|5)[-– ]minute demo/i.test(readme) && links(readme).some(videoUrl),
  'README links an actual timed 3–5 minute demo.', 'Publish a 3–5 minute demo and add its video link (a heading alone is insufficient).');
proof(/chat_protocol_spec|ChatMessage/.test(code), 'ACP implementation is present locally (not proof of live ACP).', 'Implement the ACP chat protocol locally.');
proof(links(readme).some((url) => /^https:\/\/commons-critter-christmas\.vercel\.app\/\?check=1$/.test(url)) &&
  'Public demo, repository and local execution instructions are documented.', 'Document the public demo, repository and how to run the workflow.');
proof(links(readme).some((url) => /^https:\/\/github\.com\/Uniyo-Ltd\/gov\/blob\/westminster-unwrapped\/docs\/sprint-proof\/WRITEUP\.md$/.test(url)),
  'Project write-up link is documented.', 'Add the required public project write-up link.');
proof(links(readme).some((url) => /^https:\/\/asi1\.ai\/(?:chat|share|conversation)\/[^/]+(?:\/|$)/i.test(url)),
  'ASI:One shared chat link is present (link presence is not independent verification).', 'Create and document a shareable ASI:One chat URL; do not include private chat data.');
proof(links(agentReadme).some((url) => {
  const match = url.match(/^https:\/\/agentverse\.ai\/agents?\/(agent1[a-z0-9]{30,})\/?$/i);
  return Boolean(match && readme.includes(match[1]));
}), 'Agent README links a profile-shaped Agentverse URL with an actual public agent1… address also present in the root README (presence is not registration verification).',
'Authorised operator: publish the agent, then add its Agentverse profile URL with the actual public agent1… address to both READMEs.');
const human = [
  { id: 'item1', label: 'Authorised operator: verify Agentverse registration and public profile.' },
  { id: 'item2', label: 'Observe and retain evidence of live ACP acknowledgement and reply.' },
  { id: 'item3', label: 'Independently observe ASI:One discovery and the complete end-to-end workflow.' },
  { id: 'item4', label: 'Observe tool execution in the live workflow.' },
  { id: 'item5', label: 'Validate the problem statement and target user with evidence.' },
  { id: 'item6', label: 'Authorised operator: complete London ASI:One submission and verify its Submitted status.' },
  { id: 'item7', label: 'Authorised submitter: complete event submission and retain the receipt before 2026-12-20 07:59 UTC.' },
  { id: 'item8', label: 'Run two outbound tester-link sessions of at least 45 seconds each and retain evidence.' },
  { id: 'item9', label: 'Receive two qualifying feedback notes from other builders and retain them privately.' },
  { id: 'item10', label: 'Ship and retest one change tied to actual received feedback.' },
  { id: 'item11', label: 'Review prior work, AI/tool use and licence disclosures for submission.' },
  { id: 'item12', label: 'Team lead shares Team ID privately, teammate joins and team join status is verified.' },
];
const luxorHuman = [
  { id: 'luxorItem1', label: 'Select Luxor in the Shipmas product.' },
  { id: 'luxorItem2', label: 'Observe real in-product Luxor Sandbox execution (not local or mocked execution).' },
  { id: 'luxorItem3', label: 'Provide reviewable redacted public repository evidence or a live link to judges.' },
];
missing.push(...human.map(({ id, label }) => `HUMAN APP CHECK [${id}]: ${label}`));
if (luxorMode) {
  proof(/Sandbox\.create\s*\(/.test(luxorCode) && /\.exec\s*\(/.test(luxorCode),
    'Luxor audit contains code-local Sandbox.create and .exec execution indicators (not live execution proof).',
    'Implement code-local Sandbox.create and .exec execution in agent/luxor_audit.py.');
  proof(/luxor-ai==1\.9\.1/.test(requirements), 'Luxor dependency is pinned to luxor-ai==1.9.1.', 'Pin luxor-ai==1.9.1 in agent/requirements.txt.');
  proof(/audit edition/i.test(code) && /luxor/i.test(code), 'Agent chat implementation documents an audit edition command.', 'Add an audit edition command to agent/uagents_chat.py.');
  missing.push(...luxorHuman.map(({ id, label }) => `MANUAL LUXOR EVIDENCE [${id}]: ${label}`));
}
const fetchBonuses = ['Multi-agent runtime', 'Payment Protocol', 'Cards'];
const optionalBonuses = ['Optional ads'];
if (args.includes('--template')) {
  const fields = Object.fromEntries(human.map(({ id }) => [id, false]));
  if (luxorMode) for (const { id } of luxorHuman) fields[id] = false;
  console.log(JSON.stringify(fields, null, 2));
  process.exit(0);
}
const ei = args.indexOf('--evidence');
if (ei >= 0) {
  const file = args[ei + 1];
  if (!file || file.startsWith('--')) { console.error('--evidence requires a private JSON file path.'); process.exitCode = 2; }
  else try {
    const ev = JSON.parse(await readFile(file, 'utf8'));
    for (const { id, label } of [...human, ...(luxorMode ? luxorHuman : [])]) if (ev?.[id] === true) {
      const prefix = id.startsWith('luxor') ? 'MANUAL LUXOR EVIDENCE' : 'HUMAN APP CHECK';
      const item = `${prefix} [${id}]: ${label}`;
      const index = missing.indexOf(item);
      if (index >= 0) missing.splice(index, 1);
      concrete.push(`Self-attested [${id}]: ${label}`);
    }
  } catch { console.error('Could not read valid private evidence JSON.'); process.exitCode = 2; }
}
if (args.includes('--strict')) {
  console.log('Attestations are unverified self-attestations; no network verification was performed.');
  if (missing.length && process.exitCode !== 2) process.exitCode = 1;
}
console.log('Offline hackpack readiness audit (local checks do not verify app or live evidence).');
console.log('Concrete local proofs:');
for (const item of concrete) console.log(`  PASS ${item}`);
console.log('Missing documentation or human app evidence (each item includes its next step):');
for (const item of missing) console.log(`  MISSING ${item}`);
console.log('Fetch bonuses (optional; not evidence):');
for (const item of fetchBonuses) console.log(`  BONUS ${item}`);
console.log('Optional ads (separate from Fetch bonuses):');
for (const item of optionalBonuses) console.log(`  BONUS ${item}`);
