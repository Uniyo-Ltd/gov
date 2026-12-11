import { readFile, writeFile, rename } from 'node:fs/promises';

// Run after refreshing the roster. Keep derived stats only for the matching seat and winner.
const dir = new URL('../public/mp-directory/',import.meta.url);
const {members} = JSON.parse(await readFile(new URL('members.json',dir),'utf8'));
const stats = {};
const queue = members.values();
async function get(id){
  const url=`https://members-api.parliament.uk/api/Members/${id}/LatestElectionResult`;
  for(let attempt=0;;attempt++){
    const r=await fetch(url,{signal:AbortSignal.timeout(20000)});
    if(r.status===404)return null;
    if(r.ok)return (await r.json()).value;
    if(attempt===2 || (r.status!==429 && r.status<500))throw new Error(`${id}: HTTP ${r.status}`);
    await new Promise(resolve=>setTimeout(resolve,1000*Number(r.headers.get('Retry-After')||attempt+1)));
  }
}
const canonical=s=>s.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]/g,'');
async function worker(){for(const m of queue){
  const r=await get(m.id);
  if(!r||canonical(r.constituencyName)!==canonical(m.seat))continue;
  const winner=r.candidates.find(c=>c.rankOrder===1),second=r.candidates.find(c=>c.rankOrder===2);
  if(!winner||!second||(winner.memberId!=null && winner.memberId!==m.id)||!(r.electorate>0)||winner.voteShare==null||r.majority==null)continue;
  if(winner.votes-second.votes!==r.majority)throw new Error(`Published vote counts do not reconcile for MP ${m.id}`);
  stats[m.id]={title:r.electionTitle,date:r.electionDate.slice(0,10),majority:r.majority,winnerVotes:winner.votes,runnerVotes:second.votes,runnerName:second.name,share:winner.voteShare,turnout:r.turnout/r.electorate};
}}
await Promise.all(Array.from({length:4},worker));
const out=new URL('elections.json',dir),tmp=new URL('elections.json.new',dir);await writeFile(tmp,JSON.stringify(stats)+'\n');await rename(tmp,out);console.log(`${Object.keys(stats).length}/${members.length} matched official constituency election results`);
