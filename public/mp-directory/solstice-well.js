// A ruled surface of twisted light filaments. Cache the geometry; only the travelling glints move.
const stage=document.querySelector('#civic-advent .advent-scene');
const root=document.querySelector('#civic-advent');
if(stage && root){
  const canvas=document.createElement('canvas');canvas.className='solstice-well';canvas.setAttribute('aria-hidden','true');stage.prepend(canvas);
  const ctx=canvas.getContext('2d'),plate=document.createElement('canvas'),ink=plate.getContext('2d');
  if(ctx && ink){
    const reduce=matchMedia('(prefers-reduced-motion: reduce)'),TAU=Math.PI*2,filaments=112,steps=96;
    let w=0,h=0,dpr=1,cx=0,cy=0,spread=0,rise=0,visible=false,frame=0,epoch=0,elapsed=0,glints=[];
    const xy=(phase,t)=>{const radius=spread*(.09+.91*Math.pow(Math.abs(t),2.35));const a=phase+2.1*t+.8*t*t;return [cx+radius*Math.cos(a)+spread*.12*t,cy+t*rise+radius*.18*Math.sin(a)]};
    function paint(at){ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(plate,0,0);ctx.setTransform(dpr,0,0,dpr,0,0);for(const g of glints){const t=2*((g.start+at*g.speed)%1)-1,[x,y]=xy(g.angle,t);ctx.fillStyle=g.color;ctx.beginPath();ctx.arc(x,y,g.size,0,TAU);ctx.fill()}}
    function animate(now){paint(elapsed+(now-epoch)/1000);frame=requestAnimationFrame(animate)}
    function sync(){const on=visible&&!document.hidden&&!reduce.matches&&root.dataset.motion!=='off';if(!on&&frame){cancelAnimationFrame(frame);frame=0;elapsed+=(performance.now()-epoch)/1000}if(on&&!frame){epoch=performance.now();frame=requestAnimationFrame(animate)}else if(!frame&&w)paint(elapsed)}
    function layout(){const box=stage.getBoundingClientRect();w=Math.round(box.width);h=Math.round(box.height);if(!w||!h)return;dpr=Math.min(devicePixelRatio||1,1.5);canvas.width=plate.width=Math.round(w*dpr);canvas.height=plate.height=Math.round(h*dpr);ink.setTransform(dpr,0,0,dpr,0,0);const p=stage.querySelector('.pack-stage').getBoundingClientRect();cx=p.left-box.left+p.width*.51;cy=p.top-box.top+p.height*.5;spread=Math.max(p.width*.94,170);rise=Math.min(h*.55,p.height*.64);let seed=2426;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
      for(let i=0;i<filaments;i++){const phase=i/filaments*TAU+random()*.018;ink.beginPath();for(let j=0;j<=steps;j++){const t=j/steps*2-1,[x,y]=xy(phase,t);if(j===0)ink.moveTo(x,y);else ink.lineTo(x,y)}ink.lineWidth=i%11===0?1.45:.65;ink.strokeStyle=i%11===0?'rgba(255,217,152,.54)':i%4===0?'rgba(202,177,255,.34)':'rgba(180,238,238,.28)';ink.stroke()}
      // Elliptical traces give the well a legible mouth and a plane to sit on.
      for(const end of [-1,1])for(let j=0;j<9;j++){const t=end*(.78+j*.025),r=spread*(.09+.91*Math.pow(Math.abs(t),2.35));ink.beginPath();ink.ellipse(cx+spread*.12*t,cy+t*rise,r,r*.18,0,0,TAU);ink.strokeStyle=`rgba(239,220,188,${.055+j*.012})`;ink.lineWidth=.9;ink.stroke()}
      glints=Array.from({length:66},()=>({start:random(),angle:Math.floor(random()*filaments)/filaments*TAU,speed:.045+.04*random(),size:.65+random()*.9,color:random()>.65?'#ffd792':'#c6f2ff'}));paint(elapsed);sync()}
    new ResizeObserver(layout).observe(stage);new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(stage);new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['data-motion']});reduce.addEventListener('change',sync);document.addEventListener('visibilitychange',sync);layout();
  }
}
