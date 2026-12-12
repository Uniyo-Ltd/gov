const assets = new URL('./', import.meta.url);
const STORAGE_KEY = 'commons-advent:2026:v1';
const dateFormat = new Intl.DateTimeFormat('en-GB',{dateStyle:'long',timeZone:'UTC'});
const number = day => String(day).padStart(2,'0');
function el(tag,cls,text){const node=document.createElement(tag);if(cls)node.className=cls;if(text)node.textContent=text;return node}
function link(label,href){const node=el('a','',label);node.href=href;return node}
function block(label,text,answer=false){const section=el('section',`story-block${answer?' story-answer':''}`);section.append(el('h4','record-label',label),el('p','',text));return section}
class CivicAdventCalendar extends HTMLElement {
  motionRoot(){return this.closest('#civic-advent')||this}
  motionEnabled(){return this.motionRoot().getAttribute('data-motion')!=='off'&&!this.reduceMotion?.matches&&!matchMedia('(prefers-reduced-motion: reduce)').matches}
  stopMotion(){this.flight?.cancel();this.flight=null;this.returnFlight?.cancel();this.returnFlight=null}
  chime(kind='open'){
    if(this.getAttribute('data-sound')!=='on')return;
    try{
      const AudioContext=window.AudioContext||window.webkitAudioContext;if(!AudioContext)return;
      this.audioContext??=new AudioContext();const context=this.audioContext;
      const play=()=>{
        const now=context.currentTime,osc=context.createOscillator(),gain=context.createGain();
        osc.type='sine';osc.frequency.setValueAtTime(kind==='clap'?587:440,now);osc.frequency.exponentialRampToValueAtTime(kind==='clap'?784:660,now+.11);
        gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(.045,now+.012);gain.gain.exponentialRampToValueAtTime(.0001,now+.22);
        osc.connect(gain);gain.connect(context.destination);osc.start(now);osc.stop(now+.23);
      };
      if(context.state==='suspended')context.resume().then(play).catch(()=>{});else play();
    }catch{}
  }
  async connectedCallback(){
    if(this.grid)return;
    this.grid=this.querySelector('.advent-grid');this.dialog=this.querySelector('dialog');this.display=this.querySelector('.advent-display');this.status=this.querySelector('[role=status]');this.next=this.querySelector('.unwrap-next');
    this.motionButton=this.querySelector('[data-motion]');this.soundButton=this.querySelector('[data-sound]');
    this.motionButton?.addEventListener('click',()=>{const root=this.motionRoot(),off=root.getAttribute('data-motion')!=='off';root.setAttribute('data-motion',off?'off':'on');this.motionButton.setAttribute('aria-pressed',String(this.motionEnabled()));if(off)this.stopMotion()});
    this.soundButton?.addEventListener('click',()=>{const on=this.getAttribute('data-sound')!=='on';this.setAttribute('data-sound',on?'on':'off');this.soundButton.setAttribute('aria-pressed',String(on))});
    this.motionButton?.setAttribute('aria-pressed',String(this.motionEnabled()));
    this.soundButton?.setAttribute('aria-pressed',String(this.getAttribute('data-sound')==='on'));
    this.reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
    this.motionPreferenceChanged=()=>{if(!this.motionEnabled())this.stopMotion();this.motionButton?.setAttribute('aria-pressed',String(this.motionEnabled()))};
    if(this.reduceMotion.addEventListener)this.reduceMotion.addEventListener('change',this.motionPreferenceChanged);else this.reduceMotion.addListener?.(this.motionPreferenceChanged);
    this.dialog.addEventListener('keydown',event=>{if(event.key==='Escape'){const drawer=this.display.querySelector('.impact-evidence[open]');if(drawer){event.preventDefault();event.stopPropagation();drawer.open=false;drawer.querySelector('summary')?.focus({preventScroll:true})}}},true);
    this.opened=new Set();this.clapped=new Set();this.canSave=true;
    try{const saved=JSON.parse(localStorage.getItem(STORAGE_KEY));if(saved?.version===1){this.opened=new Set(saved.opened);this.clapped=new Set(saved.clapped)}}catch{this.canSave=false}
    this.dialog.addEventListener('click',event=>{if(event.target!==this.dialog)return;const b=this.dialog.getBoundingClientRect();if(event.clientX<b.left||event.clientX>b.right||event.clientY<b.top||event.clientY>b.bottom)this.dialog.close()});
    try{
      const [adventResponse,everydayResponse]=await Promise.all([fetch(new URL('advent.json',assets)),fetch(new URL('everyday.json',assets))]);
      if(!adventResponse.ok||!everydayResponse.ok)throw Error();
      this.rows=await adventResponse.json();const everyday=await everydayResponse.json();
      if(this.rows.length!==24)throw Error();
      for(const row of this.rows){row.impact=everyday[row.id]||null;const button=el('button','advent-door');button.type='button';button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-label',`Door ${row.day}: ${row.topic}. ${row.title}`);button.classList.toggle('unwrapped',this.opened.has(row.day));button.append(el('span','door-stamp','No.'),el('span','door-number',number(row.day)),el('span','door-topic',row.topic));button.onclick=()=>this.open(row,button);this.grid.append(button)}
      this.next.disabled=false;this.next.onclick=()=>this.open(this.nextRow(),this.next);this.updateCounter();this.status.textContent='Pick any door. Each one opens a dated public record.';
    }catch{this.status.textContent='The calendar could not load. Reload this page to try again.'}
    document.addEventListener('click',async event=>{const button=event.target.closest('button[data-impact-id]');if(!button)return;await this.scoredPromise;this.openScored(Number(button.dataset.impactId),button)});
    this.scoredPromise=fetch(new URL('scored-cases.json',assets)).then(response=>response.ok?response.json():[]).then(rows=>{this.scoredRows=rows}).catch(()=>{this.scoredRows=[]});
  }
  openScored(id,trigger){
    const row=this.scoredRows?.find(item=>item.id===id);if(!row)return;this.trigger=trigger;this.returnFlight?.cancel();const from=trigger.getBoundingClientRect(),cases=row.cases||[],first=cases[0]||{},crown=el('div','story-crown'),close=el('button','story-close','×'),header=el('header','impact-header'),name=el('h3','impact-name',row.name),score=el('span','impact-score',`${cases.length} PT`);
    close.type='button';close.autofocus=true;close.setAttribute('aria-label','Close card');close.onclick=()=>this.dialog.close();name.id='story-topic';header.append(name,el('p','story-byline',row.seat));if(row.credit){const portrait=el('figure','story-portrait'),photo=el('img');photo.src=`https://members-api.parliament.uk/api/Members/${row.id}/Thumbnail`;photo.alt=`Portrait of ${row.name}`;photo.referrerPolicy='no-referrer';portrait.append(photo,el('figcaption','','© '+row.credit));header.append(portrait)}header.append(score);crown.append(el('span','foil-edition','Documented everyday changes　✦　Verified record'),close,header);
    const body=el('div','story-body impact-body'),art=el('div','impact-art-wrap'),image=document.createElement('img'),topic=(first.title||'').toLowerCase(),flavour=topic.includes('bus')?'journey':topic.includes('post office')?'community':topic.includes('nature')?'nature':'home';image.className='impact-art';image.src=new URL(`art/impact-${flavour}.svg`,assets).href;image.alt=`${flavour} illustration`;art.append(image);
    const feature=el('section','impact-feature');feature.append(el('p','impact-headline',first.title),el('p','impact-change',first.after));body.append(art,feature);
    const evidence=el('details','impact-evidence');evidence.append(el('summary','',cases.length>1?`Check all ${cases.length} documented cases`:'Check the documented case'));const list=el('div','impact-evidence-body');for(const item of cases){const section=el('section','story-block');section.append(el('h4','record-label',item.title),el('p','',`${item.before} → ${item.after}`),el('p','',item.role));const source=link(item.sourceLabel||'Check source ↗',item.source);source.target='_blank';source.rel='noopener noreferrer';section.append(source);if(item.proof){const proof=link(item.proofLabel||'Additional proof ↗',item.proof);proof.target='_blank';proof.rel='noopener noreferrer';section.append(proof)}section.append(el('time','story-date',item.date));list.append(section)}evidence.append(list);body.append(evidence);this.display.replaceChildren(crown,body);
    this.applyFoil(art);this.dialog.showModal();this.dialog.scrollTop=0;this.openRect=this.dialog.getBoundingClientRect();this.flight?.cancel();this.flight=null;if(this.motionEnabled()){const to=this.openRect,x=from.left+from.width/2-to.left-to.width/2,y=from.top+from.height/2-to.top-to.height/2;this.flight=this.dialog.animate([{transform:`translate(${x}px,${y}px) scale(.35)`,opacity:.4},{transform:'none',opacity:1}],{duration:460,easing:'cubic-bezier(.2,.78,.18,1)'})}
  }
  applyFoil(art){if(!this.motionEnabled())return;art.classList.add('foil-sweep');art.addEventListener('pointermove',event=>{const bounds=art.getBoundingClientRect();art.style.setProperty('--shine-x',`${(event.clientX-bounds.left)/bounds.width*100}%`);art.style.setProperty('--shine-y',`${(event.clientY-bounds.top)/bounds.height*100}%`)},{passive:true})}
  nextRow(){return this.rows.find(row=>!this.opened.has(row.day))||this.rows[0]}
  updateCounter(){this.querySelector('.advent-progress').textContent=`${this.opened.size} / 24 unwrapped`;this.next.firstChild.textContent=`${this.opened.size===24?'Revisit':'Unwrap'} door ${number(this.nextRow().day)} `}
  save(){if(!this.canSave)return;try{localStorage.setItem(STORAGE_KEY,JSON.stringify({version:1,opened:[...this.opened],clapped:[...this.clapped]}))}catch{this.canSave=false}}
  open(row,trigger){
    this.trigger=trigger;this.returnFlight?.cancel();this.returnFlight=null;const from=trigger.getBoundingClientRect();this.opened.add(row.day);this.save();this.grid.children[row.day-1].classList.add('unwrapped');this.updateCounter();this.chime('open');
    const crown=el('div','story-crown'),close=el('button','story-close','×');close.type='button';close.autofocus=true;close.setAttribute('aria-label','Close card');close.onclick=()=>this.dialog.close();
    const impact=row.impact||{},header=el('header','impact-header'),name=el('h3','impact-name',row.name);name.id='story-topic';
    header.append(name,el('p','story-byline',`MP for ${row.seat} · asked a parliamentary question`));
    if(row.credit){const fig=el('figure','story-portrait'),photo=el('img');photo.src=`https://members-api.parliament.uk/api/Members/${row.id}/Thumbnail`;photo.alt=`Portrait of ${row.name}`;photo.referrerPolicy='no-referrer';fig.append(photo,el('figcaption','','© '+row.credit));header.append(fig)}
    const edition=el('span','foil-edition',`${row.topic}　✦　Winter archive · Door ${number(row.day)} / 24`);
    crown.append(edition,close,header);
    const body=el('div','story-body impact-body'),art=el('div','impact-art-wrap'),illustration=document.createElement('img');illustration.className='impact-art';illustration.src=new URL(`art/impact-${impact.art||'community'}.svg`,assets).href;illustration.alt=`${impact.art||'community'} themed illustration`;art.append(illustration);
    const feature=el('section','impact-feature');feature.append(el('p','impact-headline',impact.headline||row.title),el('p','impact-change',impact.change||row.answer),el('p','impact-limit',impact.limit||'This record is a parliamentary question and answer; it does not by itself prove the MP caused a change.'));
    body.append(art,feature);
    const evidence=el('details','impact-evidence');const summary=el('summary','', 'Check the parliamentary record');evidence.append(summary);
    const evidenceBody=el('div','impact-evidence-body'),evidenceClose=el('button','evidence-close','Close record');evidenceClose.type='button';evidenceClose.onclick=()=>{evidence.open=false;summary.focus({preventScroll:true})};evidenceBody.append(evidenceClose,block('MP asked',row.question.replace(/^An MP\b/,row.name)),block('Government answered',row.answer,true),el('time','story-date','Answered '+dateFormat.format(new Date(row.date+'T00:00:00Z'))));evidence.append(evidenceBody);
    const results=link('See documented results and scores →','#results');results.className='impact-results';results.onclick=()=>{this.dialog.close();requestAnimationFrame(()=>document.querySelector('#results')?.focus({preventScroll:true}))};
    const actions=el('div','advent-actions'),clap=el('button','story-clap'),message=el('span','advent-personal');clap.type='button';message.setAttribute('role','status');const paint=()=>{const on=this.clapped.has(row.day);clap.setAttribute('aria-pressed',String(on));clap.textContent=on?'👏 Applauded · Undo':'👏 Give a clap';message.textContent=this.canSave?'Personal to this browser':'For this visit only'};clap.onclick=()=>{const applauding=!this.clapped.has(row.day);if(applauding)this.clapped.add(row.day);else this.clapped.delete(row.day);this.save();paint();if(applauding)this.chime('clap')};paint();actions.append(clap,message);body.append(evidence,results,actions);this.display.replaceChildren(crown,body);
    this.applyFoil(art);
    if(this.motionEnabled()){const sleeve=el('div','winter-tear');sleeve.setAttribute('aria-hidden','true');art.append(sleeve);sleeve.addEventListener('animationend',event=>{if(event.animationName==='release-seal')sleeve.remove()})}
    this.dialog.showModal();this.dialog.scrollTop=0;this.openRect=this.dialog.getBoundingClientRect();
    this.flight?.cancel();this.flight=null;
    if(this.motionEnabled()){const to=this.openRect,x=from.left+from.width/2-to.left-to.width/2,y=from.top+from.height/2-to.top-to.height/2;this.flight=this.dialog.animate([{transform:`translate(${x}px,${y}px) perspective(880px) rotateY(-63deg) rotateZ(-7deg) scale(${Math.min(.35,from.width/to.width)})`,opacity:.4},{transform:'translate(0,0) perspective(880px) rotateY(2deg) rotateZ(.4deg) scale(1.01)',opacity:1,offset:.8},{transform:'none',opacity:1}],{duration:460,easing:'cubic-bezier(.2,.78,.18,1)'})}
  }
}
if(!customElements.get('civic-advent'))customElements.define('civic-advent',CivicAdventCalendar);
