import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdtempSync, writeFileSync, rmSync, mkdirSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
const sourceScript = fileURLToPath(new URL('../scripts/check-hackpack.mjs', import.meta.url));
const fakeProject = (files) => {
 const dir=mkdtempSync(path.join(tmpdir(),'hackpack-'));
 const script=path.join(dir,'scripts','check-hackpack.mjs');
 mkdirSync(path.dirname(script),{recursive:true});
 copyFileSync(sourceScript,script);
 for (const [name,content] of Object.entries(files)) {
  const file=path.join(dir,name); mkdirSync(path.dirname(file),{recursive:true}); writeFileSync(file,content);
 }
 return {dir,run:(...args)=>spawnSync(process.execPath,[script,...args],{encoding:'utf8'})};
};
const setup='Clone and run locally: npm ci; pip install -r agent/requirements.txt\nnode --test tests/*.test.mjs';
const address=`https://agentverse.ai/agents/agent1${'a'.repeat(30)}`;
const badge=(name)=>`https://img.shields.io/badge/${name}-blue`;
const completeRoot=`[innovationlab](${badge('innovationlab')}) [hackathon](${badge('hackathon')})
${setup}
3-minute demo https://youtu.be/example
Demo https://commons-critter-christmas.vercel.app/?check=1
Repo https://github.com/Uniyo-Ltd/gov/tree/westminster-unwrapped
Writeup https://github.com/Uniyo-Ltd/gov/blob/westminster-unwrapped/docs/sprint-proof/WRITEUP.md
Chat https://asi1.ai/chat/example
Agent ${address}`;
const completeAgent=`[innovationlab](${badge('innovationlab')}) [hackathon](${badge('hackathon')})
Profile ${address}`;
const completeFiles={'README.md':completeRoot,'agent/README.md':completeAgent,'agent/uagents_chat.py':'chat_protocol_spec ChatMessage'};
test('--template prints only parseable JSON and exits immediately', () => {
 const f=fakeProject({'README.md':'','agent/README.md':''});
 try { const r=f.run('--template'); assert.equal(r.status,0,r.stderr);
  assert.deepEqual(Object.keys(JSON.parse(r.stdout)),Array.from({length:12},(_,i)=>`item${i+1}`));
 } finally {rmSync(f.dir,{recursive:true,force:true});}
});
test('missing-doc audit is isolated from repository documentation', () => {
 const f=fakeProject({'README.md':'','agent/README.md':''});
 try { const r=f.run(); assert.equal(r.status,0,r.stderr);
  assert.match(r.stdout,/public project write-up/i);
  assert.match(r.stdout,/actual public agent1/);
 } finally {rmSync(f.dir,{recursive:true,force:true});}
});
test('strict distinguishes complete and partial evidence and keeps evidence private', () => {
 const f=fakeProject(completeFiles); const file=path.join(f.dir,'PRIVATE.json');
 try {
  let r=f.run('--strict','--evidence',file); assert.equal(r.status,2);
  writeFileSync(file,JSON.stringify({item1:true})); r=f.run('--strict','--evidence',file); assert.equal(r.status,1); assert.match(r.stdout,/MISSING/);
  const template=JSON.parse(f.run('--template').stdout);
  writeFileSync(file,JSON.stringify(Object.fromEntries(Object.keys(template).map(k=>[k,true]))));
  r=f.run('--strict','--evidence',file); assert.equal(r.status,0,r.stdout); assert.match(r.stdout,/Self-attested \[item1\]:/); assert.match(r.stdout,/unverified self-attestations/i); assert.doesNotMatch(r.stdout,new RegExp(file)); assert.doesNotMatch(r.stdout,/PRIVATE\.json/);
  writeFileSync(file,'not json'); r=f.run('--strict','--evidence',file); assert.equal(r.status,2); assert.doesNotMatch(r.stdout,/not json/);
 } finally { rmSync(f.dir,{recursive:true,force:true}); }
});
test('strict requires the agent profile address in both READMEs', () => {
 const files={...completeFiles,'README.md':completeRoot.replace(address,`https://agentverse.ai/agents/agent1${'b'.repeat(30)}`)};
 const f=fakeProject(files); const evidence=path.join(f.dir,'PRIVATE.json');
 try {
  const template=JSON.parse(f.run('--template').stdout);
  writeFileSync(evidence,JSON.stringify(Object.fromEntries(Object.keys(template).map(k=>[k,true]))));
  const r=f.run('--strict','--evidence',evidence);
  assert.equal(r.status,1);
  assert.match(r.stdout,/both READMEs/i);
  assert.doesNotMatch(r.stdout,/HUMAN APP CHECK/);
 } finally {rmSync(f.dir,{recursive:true,force:true});}
});
test('Luxor template exposes manual attestations separately', () => {
 const f=fakeProject({});
 try {
  const r=f.run('--luxor','--template'); assert.equal(r.status,0,r.stderr);
  const fields=JSON.parse(r.stdout);
  assert.equal(fields.luxorItem1,false); assert.equal(fields.luxorItem2,false); assert.equal(fields.luxorItem3,false);
 } finally {rmSync(f.dir,{recursive:true,force:true});}
});
test('Luxor strict audit rejects missing and simulated-only proof', () => {
 const f=fakeProject({...completeFiles,
  'agent/luxor_audit.py':'# Sandbox.create()\\n# .exec()',
  'agent/requirements.txt':'luxor-ai==1.9.1',
  'agent/uagents_chat.py':'chat_protocol_spec ChatMessage luxor audit edition',
 });
 const evidence=path.join(f.dir,'PRIVATE.json');
 try {
  let r=f.run('--luxor','--strict'); assert.equal(r.status,1); assert.match(r.stdout,/MANUAL LUXOR EVIDENCE/);
  writeFileSync(evidence,JSON.stringify({luxorItem1:true,luxorItem2:true,luxorItem3:true}));
  r=f.run('--luxor','--strict','--evidence',evidence);
  assert.equal(r.status,1); assert.match(r.stdout,/Sandbox\.create and \.exec/);
  assert.doesNotMatch(r.stdout,/MANUAL LUXOR EVIDENCE/);
 } finally {rmSync(f.dir,{recursive:true,force:true});}
});
test('Luxor local code and dependency indicators cannot be replaced by manual attestations', () => {
 const f=fakeProject({...completeFiles,'agent/uagents_chat.py':'chat_protocol_spec ChatMessage'});
 const evidence=path.join(f.dir,'PRIVATE.json');
 try {
  writeFileSync(evidence,JSON.stringify({luxorItem1:true,luxorItem2:true,luxorItem3:true}));
  const r=f.run('--luxor','--strict','--evidence',evidence);
  assert.equal(r.status,1); assert.match(r.stdout,/agent\/luxor_audit\.py/); assert.match(r.stdout,/luxor-ai==1\.9\.1/);
 } finally {rmSync(f.dir,{recursive:true,force:true});}
});
