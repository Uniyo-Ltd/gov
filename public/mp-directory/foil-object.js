import * as THREE from './vendor/three.module.js';

const root = document.querySelector('#civic-advent');
const stage = root?.querySelector('.pack-stage');
const button = stage?.querySelector('button[data-pull-pack]');
if (button) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let renderer, scene, camera, pack, particles, frame = 0, visible = false, ready = false, contextLost = false, pointerX = 0, pointerY = 0;
  const canvas = document.createElement('canvas');
  canvas.className = 'foil-object';
  canvas.setAttribute('aria-hidden', 'true');
  const width = 2.12, height = 2.84;
  const group = new THREE.Group();
  const material = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: .68, roughness: .27, clearcoat: .72, clearcoatRoughness: .22, anisotropy: .85, iridescence: .82, iridescenceIOR: 1.32, iridescenceThicknessRange: [120, 520], side: THREE.DoubleSide });

  // A compact procedural studio environment supplies broad, readable foil reflections without network assets.
  function studioEnvironment() {
    const data = new Uint8Array(256 * 128 * 4);
    for (let y = 0; y < 128; y++) for (let x = 0; x < 256; x++) {
      const u = x / 256, v = y / 128;
      let c = v < .46 ? [34, 50, 57] : [12, 18, 23];
      const band = Math.max(0, 1 - Math.abs(v - (.17 + .035 * Math.sin(u * 6.28))) * 22);
      const panel = Math.max(0, 1 - Math.abs(u - .22) * 25) + Math.max(0, 1 - Math.abs(u - .73) * 20);
      const shine = Math.min(1, band * .72 + panel * .48);
      const i = (y * 256 + x) * 4;
      data[i] = c[0] + (235 - c[0]) * shine; data[i + 1] = c[1] + (226 - c[1]) * shine; data[i + 2] = c[2] + (200 - c[2]) * shine; data[i + 3] = 255;
    }
    const texture = new THREE.DataTexture(data, 256, 128, THREE.RGBAFormat);
    texture.mapping = THREE.EquirectangularReflectionMapping; texture.colorSpace = THREE.SRGBColorSpace; texture.needsUpdate = true;
    const pmrem = new THREE.PMREMGenerator(renderer);
    let env;
    try { env = pmrem.fromEquirectangular(texture).texture; }
    finally { texture.dispose(); pmrem.dispose(); }
    return env;
  }
  function sheet(w, h, nx, ny, bulge, z) {
    const positions = [], uvs = [], indices = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const u = i / nx, v = j / ny;
      const edge = Math.min(u, 1-u, v, 1-v);
      const puff = bulge*Math.sin(Math.PI*u)*Math.sin(Math.PI*v);
      const fold = (u,v) => {
        const corners = Math.max(0, 1 - Math.min(Math.hypot(u,v),Math.hypot(1-u,v),Math.hypot(u,1-v),Math.hypot(1-u,1-v))*5);
        const diagonal = Math.sin((u+v)*34 + .3) + .55*Math.sin((u-v)*47);
        const taper = Math.max(0,1-Math.abs(v-.08)*9) + Math.max(0,1-Math.abs(v-.92)*9);
        return corners * taper * diagonal * .009;
      };
      positions.push((u-.5)*w, (v-.5)*h, z + puff - .045*Math.exp(-edge*28) + (z>0 ? fold(u,v) : 0));
      uvs.push(u, v);
      if (i < nx && j < ny) { const a=j*(nx+1)+i,b=a+nx+1; indices.push(a,a+1,b,b,a+1,b+1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2)); g.setIndex(indices); g.computeVertexNormals(); return g;
  }
  function seam(y, phase=0) {
    const positions=[], indices=[]; const nx=72, ny=5, hh=.19;
    for(let j=0;j<=ny;j++) for(let i=0;i<=nx;i++){
      const u=i/nx, v=j/ny, crimp=Math.sin(u*nx*.72+phase)*.018 + Math.sin(u*nx*1.63+phase)*.006;
      positions.push((u-.5)*width, y+(v-.5)*hh, .055+crimp+Math.sin(Math.PI*v)*.008);
      if(i<nx&&j<ny){const a=j*(nx+1)+i,b=a+nx+1;indices.push(a,b,a+1,b,b+1,a+1)}
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();
    const m=new THREE.MeshPhysicalMaterial({color:0xd9c69a,metalness:.93,roughness:.2,clearcoat:1,side:THREE.DoubleSide});
    const mesh=new THREE.Mesh(g,m); mesh.position.z=.008; group.add(mesh);
    // Fine transverse knurling catches studio highlights across the compressed seal.
    const lines=[]; for(let i=0;i<=60;i++){const x=(i/60-.5)*width;lines.push(x,y-hh*.43,.075,x,y+hh*.43,.075)}
    const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(lines,3));group.add(new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color:0xf6e8c5,transparent:true,opacity:.42})));
  }
  function animate() {
    frame = 0;
    if (!ready || contextLost || !visible || document.hidden || root.querySelector('dialog[open]')) return;
    const moving = root.getAttribute('data-motion') !== 'off' && !reduce.matches;
    const t = performance.now() * .00035;
    if (moving) {
      pack.rotation.y += (pointerX * .25 + Math.sin(t) * .045 - pack.rotation.y) * .045;
      pack.rotation.x += (-pointerY * .2 + Math.sin(t * .7) * .025 - pack.rotation.x) * .045;
      particles.rotation.y=Math.sin(t*.7)*.045;
      pack.rotation.z = THREE.MathUtils.lerp(pack.rotation.z, -.14 + Math.sin(t*.55)*.012, .035);
      const light = scene.getObjectByName('foil-light');
      light.position.x = Math.sin(t * 1.6) * 3.1; light.position.y = Math.cos(t * 1.1) * 2.3;
    }
    renderer.render(scene,camera);
    if (moving) frame = requestAnimationFrame(animate);
  }
  function sync() {
    if (!ready || contextLost || !visible || document.hidden || root.querySelector('dialog[open]')) {
      if(frame) cancelAnimationFrame(frame); frame=0; return;
    }
    if (!frame) {
      if(root.getAttribute('data-motion') === 'off' || reduce.matches) renderer.render(scene,camera);
      else frame=requestAnimationFrame(animate);
    }
  }
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(360, 430, false); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.16;
    scene = new THREE.Scene(); scene.environment = studioEnvironment();
    camera = new THREE.PerspectiveCamera(31, 360/430, .1, 30); camera.position.set(0,0,7.2); camera.lookAt(0,0,0);
    scene.add(new THREE.HemisphereLight(0xd9efff,0x381c23,1.35));
    const key=new THREE.PointLight(0xfff1d8,95,18,2);key.position.set(-3.2,3.5,4);scene.add(key);
    const movingLight=new THREE.PointLight(0x9de7ff,72,16,2);movingLight.name='foil-light';movingLight.position.set(2,1,3);scene.add(movingLight);
    const rim=new THREE.PointLight(0xff78d2,44,12,2);rim.position.set(2.7,.4,-2.2);scene.add(rim);
    const particlePositions=new Float32Array(90*3);
    for(let i=0;i<90;i++){particlePositions[i*3]=(Math.random()-.5)*4.2;particlePositions[i*3+1]=(Math.random()-.5)*5;particlePositions[i*3+2]=(Math.random()-.5)*1.8-.35}
    const particleGeometry=new THREE.BufferGeometry();particleGeometry.setAttribute('position',new THREE.BufferAttribute(particlePositions,3));
    particles=new THREE.Points(particleGeometry,new THREE.PointsMaterial({color:0xf6ddb1,size:.022,transparent:true,opacity:.62,depthWrite:false}));scene.add(particles);
    pack = new THREE.Group(); pack.rotation.set(0,.192,-.14); scene.add(pack); pack.add(group);
    const loader=new THREE.TextureLoader();
    loader.load(new URL('./art/frostwing-print.svg',import.meta.url).href, texture=>{
      if(contextLost) { texture.dispose(); return; }
      texture.colorSpace=THREE.SRGBColorSpace; texture.anisotropy=renderer.capabilities.getMaxAnisotropy();
      material.map=texture; material.needsUpdate=true;
      const front=new THREE.Mesh(sheet(width,height,40,54,.055,.12),material); group.add(front);
      const backMat=new THREE.MeshPhysicalMaterial({color:0x104038,metalness:.74,roughness:.32,clearcoat:.8,side:THREE.DoubleSide});
      const back=new THREE.Mesh(sheet(width,height,40,54,.045,-.12),backMat);back.rotation.y=Math.PI;group.add(back);
      seam(height/2-.04);seam(-height/2+.04,1.2);
      const outline=new THREE.Shape(); outline.moveTo(-width/2+.08,-height/2);outline.lineTo(width/2-.08,-height/2);outline.quadraticCurveTo(width/2,-height/2,width/2,-height/2+.08);outline.lineTo(width/2,height/2-.08);outline.quadraticCurveTo(width/2,height/2,width/2-.08,height/2);outline.lineTo(-width/2+.08,height/2);outline.quadraticCurveTo(-width/2,height/2,-width/2,height/2-.08);outline.lineTo(-width/2,-height/2+.08);outline.quadraticCurveTo(-width/2,-height/2,-width/2+.08,-height/2);
      const edge=new THREE.Mesh(new THREE.ExtrudeGeometry(outline,{depth:.065,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.018,bevelThickness:.018}),new THREE.MeshPhysicalMaterial({color:0x927c55,metalness:.9,roughness:.24}));edge.position.z=-.035;group.add(edge);
      renderer.render(scene,camera); ready=true;
      if(!canvas.isConnected){button.append(canvas);}
      canvas.style.display='block'; button.classList.add('has-foil-model'); sync();
    },undefined,()=>{});
    const resize=new ResizeObserver(()=>{if(!renderer)return;const r=button.getBoundingClientRect();if(!r.width||!r.height)return;const d=Math.min(devicePixelRatio||1,2);renderer.setPixelRatio(d);renderer.setSize(r.width,r.height,false);camera.aspect=r.width/r.height;camera.updateProjectionMatrix();sync()});resize.observe(button);
    const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()});observer.observe(button);
    button.addEventListener('pointermove',event=>{const r=button.getBoundingClientRect();pointerX=(event.clientX-r.left)/r.width*2-1;pointerY=(event.clientY-r.top)/r.height*2-1},{passive:true});
    button.addEventListener('pointerleave',()=>{pointerX=pointerY=0},{passive:true});
    document.addEventListener('visibilitychange',sync);root.addEventListener('change',sync);new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['data-motion']});
    root.addEventListener('close',sync,true);root.addEventListener('click',()=>requestAnimationFrame(sync),true);
    reduce.addEventListener?.('change',sync);
    canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();contextLost=true;canvas.style.display='none';button.classList.remove('has-foil-model');if(frame)cancelAnimationFrame(frame);frame=0;},{once:true});
  } catch { canvas.remove(); }
}
