const assets = new URL('./', import.meta.url);
const api = 'https://members-api.parliament.uk/api/';
const postcodeApi = 'https://api.postcodes.io/postcodes/';
const textKey = s => s.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
import { rankMembers } from './search-filter.js';
import { appendReceiptActions } from './receipt.js';
const pounds = new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP'});
const num = new Intl.NumberFormat('en-GB');
const PAGE = 6;
const postcode = /^(?:[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}|GIR\s*0AA)$/i;
function el(tag, text, cls) {const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;}
function link(text,url){const a=el('a',text);a.href=url;return a;}
async function json(url,options){const r=await fetch(url,options);if(!r.ok)throw new Error(String(r.status));return r.json();}
class MPDirectory extends HTMLElement {
  async connectedCallback(){
    if(this.mounted)return;this.mounted=true;
    if(typeof WebAssembly==='object')this.loadWasm();
    this.form=this.querySelector('[data-name-search]');this.input=this.form.querySelector('input');this.postcodeForm=this.querySelector('[data-postcode-search]');this.postcodeInput=this.postcodeForm.querySelector('input');this.status=this.querySelector('[role=status]');this.results=this.querySelector('.mp-results');this.nav=this.querySelector('nav');this.seq=0;
    this.form.addEventListener('submit',event=>{event.preventDefault();this.search(true,this.input.value,false)});
    this.postcodeForm.addEventListener('submit',event=>{event.preventDefault();this.search(true,this.postcodeInput.value,true)});
    this.input.addEventListener('input',()=>{if(this.input.value.trim())this.search(false,this.input.value,false);else this.clearResults()});
    this.querySelector('[data-clear]').addEventListener('click',()=>{this.input.value='';this.postcodeInput.value='';this.clearResults();this.input.focus()});
    this.querySelector('[data-unwrap]').addEventListener('click',()=>this.unwrap());
    this.querySelector('[data-browse]').addEventListener('click',()=>this.browse());
    try{
      const [roster,elections,pack]=await Promise.all(['members.json','elections.json','first-pack.json'].map(file=>json(new URL(file,assets))));
      this.rows=roster.members.map(m=>({...m,key:textKey(m.name+' '+m.seat)}));this.elections=elections;this.pack=pack;
      const records=await Promise.allSettled(['scored-cases.json','everyday.json','advent.json'].map(file=>json(new URL(file,assets))));
      this.scored=records[0].status==='fulfilled'?records[0].value:[];
      this.everyday=records[1].status==='fulfilled'?records[1].value:{};
      this.advent=records[2].status==='fulfilled'?records[2].value:[];
      this.close=this.rows.filter(m=>this.elections[m.id]).sort((a,b)=>this.elections[a.id].majority-this.elections[b.id].majority||a.id-b.id);
      this.querySelector('.roster-info').textContent='Browse election results by winning margin. A close result describes the vote count, not the MP.';
      const sharedId=new URLSearchParams(location.search).get('mp'),shared=this.rows.find(m=>String(m.id)===sharedId);
      if(this.input.value.trim())this.search(false);else if(shared){this.filtered=[shared];this.offset=0;this.sortBy='roster';this.render();this.focusRecord()}else this.browse()
    }catch{this.status.textContent='The directory could not load. Reload or use Parliament’s official finder.';return}
    const sources=await Promise.allSettled(['finance.json','staffing.json','office-pound.json'].map(file=>json(new URL(file,assets))));
    [this.finance,this.staffing,this.office]=sources.map(result=>result.status==='fulfilled'?result.value:null);
    this.statsReady=true;if(this.filtered){const restore=this.results.contains(document.activeElement)&&document.activeElement.matches('.card-name');this.render();if(restore)this.focusRecord()}
  }
  focusRecord(){
    const heading=this.results.querySelector('.card-name');if(!heading)return;
    heading.tabIndex=-1;heading.focus({preventScroll:true});heading.scrollIntoView({block:'center'});
  }
  async loadWasm(){
    try{
      const response=await fetch(new URL('search-index.tsv',assets));if(!response.ok)throw new Error(String(response.status));
      const wasm=await import('./search-wasm/mp_search_wasm.js');
      await wasm.default();
      wasm.set_index(await response.text());this.wasmRank=wasm.rank;
    }catch{this.wasmRank=null}
  }
  clearResults(){if(this.rows)this.browse()}
  unwrap(){
    if(!this.rows)return;
    ++this.seq;this.controller?.abort();this.input.value='';
    const pool=this.rows.filter(m=>m.id!==this.lastRandom);const m=pool[Math.floor(Math.random()*pool.length)];
    this.lastRandom=m.id;this.filtered=[m];this.offset=0;this.sortBy='roster';this.status.textContent='A member selected at random.';this.render();
  }
  browse(){
    if(!this.close)return;
    ++this.seq;this.controller?.abort();this.input.value='';this.filtered=this.close;this.offset=0;this.sortBy='margin';this.render();
  }
  async search(submit,value=this.input.value,isPostcode=false){
    const seq=++this.seq;this.controller?.abort();if(!this.rows)return;
    const q=value.trim();this.offset=0;
    if(!q){this.clearResults();return}
    if(isPostcode){
      if(!postcode.test(q)){this.status.textContent='Enter a complete UK postcode, such as SW1A 0AA.';this.postcodeInput.focus();return}
      this.status.textContent='Looking up constituency…';this.controller=new AbortController();
      try {
        const url=new URL(encodeURIComponent(q.toUpperCase().replace(/\s+/g,'')),postcodeApi);
        const response=await fetch(url,{signal:this.controller.signal,referrerPolicy:'no-referrer'});
        if(seq!==this.seq)return;
        if(response.status===404){this.status.textContent='That postcode was not found. Check it and try again.';return}
        if(!response.ok)throw new Error('service');
        const result=await response.json();
        if(seq!==this.seq)return;
        if(result.status!==200||!result.result){this.status.textContent='No constituency was returned for that postcode. Check it or search by constituency.';return}
        const seat=textKey(result.result.parliamentary_constituency_2024||result.result.parliamentary_constituency||'');
        this.filtered=this.rows.filter(m=>textKey(m.seat)===seat);
        this.empty='The constituency was found, but no sitting MP matched it in this directory.';
      }catch(error){if(seq!==this.seq||error.name==='AbortError')return;this.status.textContent=navigator.onLine===false?'You appear to be offline. Reconnect to look up a postcode, or search a constituency already loaded.':'Postcode lookup is temporarily unavailable. Search by constituency instead.';return}
    }else{const ids=this.wasmRank?JSON.parse(this.wasmRank(q,this.rows.length)):null;const found=ids&&new Set(ids);this.filtered=found?this.rows.filter(m=>found.has(m.id)):rankMembers(this.rows,q);this.empty='No matching MP or constituency. Try a surname or constituency.'}
    this.sortBy='roster';this.render();
    if(isPostcode&&this.filtered.length)this.focusRecord();
  }
  render(){
    const rows=this.filtered;
    this.results.replaceChildren();this.nav.replaceChildren();if(!rows.length){this.status.textContent=this.empty||'No matching card.';return}
    this.status.textContent=this.sortBy==='margin'?`Smallest winning margins first · cards ${this.offset+1}–${Math.min(this.offset+PAGE,rows.length)} of ${rows.length}`:`Showing ${this.offset+1}–${Math.min(this.offset+PAGE,rows.length)} of ${rows.length} ${rows.length===1?'MP':'MPs'}`;
    for(const m of rows.slice(this.offset,this.offset+PAGE))this.results.append(this.card(m));
    if(rows.length<=PAGE)return;
    for(const [name,delta,disabled] of [['Previous',-PAGE,this.offset===0],['Next',PAGE,this.offset+PAGE>=rows.length]]){const btn=el('button',name);btn.type='button';btn.disabled=disabled;btn.addEventListener('click',()=>{this.offset+=delta;this.render();this.status.scrollIntoView({block:'nearest'});this.nav.querySelector(`button:${delta>0?'last':'first'}-child:not(:disabled)`)?.focus()});this.nav.append(btn)}
  }
  card(m){
    const e=this.elections[m.id],card=el('article',undefined,'mp-match'),profile=`https://members.parliament.uk/member/${m.id}/`;
    card.append(el('span',`UK Parliament member   •   № ${m.id}`,'card-serial'),el('h3',m.name,'card-name'));
    const frame=el('figure',undefined,'portrait-stage'),local=this.pack[m.id],credit=local?.credit||m.credit;
    if(credit){const photo=el('img',undefined,'mp-photo');photo.src=local?new URL(local.file,assets):api+`Members/${m.id}/Thumbnail`;photo.alt=`Portrait of ${m.name}`;photo.referrerPolicy='no-referrer';const caption=el('figcaption',undefined,'photo-credit');caption.append(link(credit,local?.source||profile+'career'));frame.append(photo,caption)}
    else{frame.classList.add('no-photo');frame.append(link('Official portrait ↗',api+`Members/${m.id}/Portrait`))}
    card.append(frame,el('div',`${m.seat}  ·  ${m.party}`,'party-strip'));
    const note=`Winning margin: ${num.format(e.majority)} ${e.majority===1?'vote':'votes'}.`;
    card.append(el('p',note,'civic-note'));
    const annual=this.office?.members[m.id];
    if(annual?.total>0 && annual.staff!==null){const p=Math.round(100*annual.staff/annual.total);const visual=el('div',undefined,'staff-share');visual.setAttribute('role','img');visual.setAttribute('aria-label',`About ${p} per cent of recorded parliamentary work costs paid for staff in ${this.office.year}`);const track=el('span',undefined,'staff-share-track');track.append(el('span',undefined,'staff-share-fill'));track.firstChild.style.width=`${p}%`;visual.append(track);const note=el('p',`About ${p}p of every £1 spent on recorded parliamentary work costs went to staff in ${this.office.year}.`,'pound-note');card.append(note,visual)}
    const back=el('details',undefined,'card-back');back.append(el('summary','Turn over: check the numbers'),el('p',`${e.title} (${e.date}): ${num.format(e.winnerVotes)} votes for ${m.name}; ${num.format(e.runnerVotes)} for ${e.runnerName}. Turnout: ${(100*e.turnout).toFixed(1)}%.`),link('Official election count ↗',profile+'electionresult'));
    if(annual)back.append(el('p',`${this.office.year} recorded parliamentary work costs: ${pounds.format(annual.total/100)}. Staffing: ${annual.staff===null?'not stated':pounds.format(annual.staff/100)}. The total includes staff, accommodation, travel and subsistence, winding-up and other costs; it is not the MP’s personal salary or just constituency office or rent costs.`),link('IPSA annual spending return ↗',this.office.source));
    if(this.finance){
      const f=this.finance,c=f.spend[m.id],s=f.support[m.id],detail=el('details');
      detail.append(el('summary',c?`${f.period} office costs: ${pounds.format(c.totalPence/100)}`:`No ${f.period} IPSA spending row for this MP`));
      if(c){const ul=el('ul',undefined,'tree-leaves');for(const v of c.categories){const li=el('li');li.append(el('span',v.name),el('b',v.pence===null?'N/A':pounds.format(v.pence/100)));if(v.remainingPence!=null)li.append(el('span',`${pounds.format(Math.abs(v.remainingPence)/100)} ${v.remainingPence<0?'over budget':'remaining'}`));ul.append(li)}detail.append(ul);if(this.staffing?.[m.id]){const roles=Object.entries(this.staffing[m.id]);detail.append(el('p','Reported staff role entries: '+(roles.length?roles.map(([role,n])=>`${role} × ${n}`).join('; '):'None listed in the “Other staff job title” field.')),link('IPSA staffing return ↗','https://www.theipsa.org.uk/api/download?type=otherInfo&year=24_25'))}}
      detail.append(link('IPSA annual ledger ↗',f.spendUrl));back.append(detail);
      const support=el('details');support.append(el('summary',s?`Registered support: ${pounds.format(s.grossPence/100)}`:'No donation entry in this edition'));support.append(el('p','Category 2, '+f.registerDate+'. Gross before returns, including indirect and in-kind support. Missing entries are not lifetime totals.'));if(s?.entries){const list=el('ul');for(const entry of s.entries)list.append(el('li',`${entry.donor} · ${entry.valuePence==null?'Value not stated':pounds.format(entry.valuePence/100)}${entry.type?' · '+entry.type:''}`));support.append(list)}support.append(link('View the register edition ↗',f.registerUrl));back.append(support)
    }else back.append(el('p',this.statsReady?'Finance snapshot unavailable. Consult the official sources.':'Loading finance snapshot…'));
    const foot=el('div',undefined,'mp-links');foot.append(link('Parliament profile ↗',profile+'career'),link('Election result ↗',profile+'electionresult'),link('Interests ↗',profile+'registeredinterests'));back.append(foot);card.append(back);
    const scored=this.scored?.find(row=>row.id===m.id),reviewed=scored?.cases?.[0],everyday=this.everyday?.[m.id],door=this.advent?.find(row=>row.id===m.id);
    const outcome=reviewed?{title:reviewed.title,change:reviewed.after,limit:reviewed.role,sourceLabel:reviewed.sourceLabel,source:reviewed.source,date:reviewed.date}:everyday&&door?{title:everyday.headline,change:everyday.change,limit:everyday.limit,sourceLabel:'UK Parliament written question',source:door.source,date:door.date}:null;
    appendReceiptActions(card,{kind:'mp',id:m.id,title:outcome?.title||m.name,seat:outcome?`${m.name} · ${m.seat}`:m.seat,change:outcome?.change||'No reviewed outcome in this edition. This is not zero impact.',limit:outcome?.limit||'The election result identifies the winner. It does not measure their impact on people’s lives.',sourceLabel:outcome?.sourceLabel||'UK Parliament · member profile',source:outcome?.source||profile,date:outcome?.date});
    return card;
  }
}
if(!customElements.get('mp-directory'))customElements.define('mp-directory',MPDirectory);
