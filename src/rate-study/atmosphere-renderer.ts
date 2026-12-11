import * as THREE from 'three';

export interface AtmosphereRenderer {
  resize(width: number, height: number, dpr: number): void;
  render(frame: AtmosphereFrame): void;
  dispose(): void;
}
const vertexShader = `
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vViewPosition;
uniform float uTime;
uniform vec2 uPointer;
uniform float uEnergy;
void main() {
  vUv = uv;
  vec3 p = position;
  float wave = sin(uv.x * 9.0 + uv.y * 5.2 + uTime * (0.12 + uEnergy * 0.12) + uPointer.x * 1.1);
  float swell = cos(uv.y * 11.0 - uv.x * 4.4 + uTime * (0.1 + uEnergy * 0.08) + uPointer.y);
  p.z += (0.075 + uEnergy * 0.08) * wave + (0.04 + uEnergy * 0.05) * swell;
  vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
  vNormal = normalize(normalMatrix * normal);
  vViewPosition = -mvPosition.xyz;
  gl_Position = projectionMatrix * mvPosition;
}`;

const fragmentShader = `
precision highp float;
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vViewPosition;
uniform float uTime;
uniform vec2 uPointer;
uniform float uEnergy;
uniform sampler2D uNoise;
float noise(vec2 p) { return texture2D(uNoise, p/64.).r; }
void main() {
  vec2 uv=vUv;
  float flow=noise(uv*vec2(8.,14.)+vec2(uTime*(.025+uEnergy*.02),-uTime*.022)+uPointer*.12);
  float bend=sin(uv.x*12.0+uv.y*7.0+flow*2.3+uPointer.x*.45+uEnergy*.5)*.018;
  vec2 q=uv+vec2(bend,flow*.012);
  float field=noise(q*vec2(19.,31.)+flow*1.5+uEnergy*.4);
  float contour=sin((q.y*40.0+q.x*15.0+field*3.1+noise(q*7.)*1.6+uEnergy*1.8)*6.28318);
  float etched=smoothstep(.38,.95,contour*.5+.5);
  vec3 n=normalize(vNormal);
  vec3 viewDir=normalize(vViewPosition);
  vec3 light=normalize(vec3(-.52,.65,1.1));
  float diffuse=max(dot(n,light),0.0);
  float rim=pow(1.0-max(dot(n,viewDir),0.0),2.2);
  float grain=(texture2D(uNoise,gl_FragCoord.xy/64.).r-.5)*.018;
  vec3 copper=vec3(.58,.27,.16), silver=vec3(.64,.65,.64), shadow=vec3(.065,.052,.05);
  float patina=smoothstep(.28,.76,noise(q*vec2(10.,17.)+flow*2.));
  vec3 base=mix(copper,silver,smoothstep(.15,.86,field*.65+uv.x*.36));
  base=mix(base,shadow,patina*.32);
  vec3 color=base*(.22+diffuse*.78+etched*.22) + vec3(1.,.48,.27)*rim*.28;
  color+=vec3(.74,.39,.24)*etched*(.12+uEnergy*.14) + grain;
  gl_FragColor=vec4(color,1.0);
}`;

export interface AtmosphereFrame { time: number; x: number; y: number; energy: number }

export function createAtmosphereRenderer(canvas: HTMLCanvasElement | OffscreenCanvas): AtmosphereRenderer {
  const renderer = new THREE.WebGLRenderer({ canvas: canvas as HTMLCanvasElement, antialias: true, alpha: false, powerPreference: 'low-power' });
  renderer.setClearColor('#0B0B0D', 1);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0B0B0D');
  const camera = new THREE.PerspectiveCamera(34, 1, .1, 20);
  camera.position.z = 6.5;
  const geometry = new THREE.TorusKnotGeometry(1.05, .29, 180, 20, 2, 3);
  const pixels = new Uint8Array(64 * 64 * 4);
  let seed = 831;
  for (let i = 0; i < pixels.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    pixels[i] = pixels[i + 1] = pixels[i + 2] = seed >>> 24;
    pixels[i + 3] = 255;
  }
  const noiseMap = new THREE.DataTexture(pixels, 64, 64);
  noiseMap.wrapS = noiseMap.wrapT = THREE.RepeatWrapping;
  noiseMap.minFilter = noiseMap.magFilter = THREE.LinearFilter;
  noiseMap.needsUpdate = true;
  const pointer = new THREE.Vector2();
  const material = new THREE.ShaderMaterial({
    vertexShader, fragmentShader,
    uniforms: { uNoise: { value: noiseMap }, uTime: { value: 0 }, uPointer: { value: pointer }, uEnergy: { value: .5 } },
    side: THREE.DoubleSide,
  });
  const sculpture = new THREE.Mesh(geometry, material);
  sculpture.rotation.set(.3, -.22, -.18);
  scene.add(sculpture);
  let disposed = false;
  return {
    resize(width: number, height: number, dpr: number) {
      if (disposed) return;
      renderer.setPixelRatio(dpr);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    },
    render({ time, x, y, energy }: AtmosphereFrame) {
      if (disposed) return;
      pointer.set(x, y);
      material.uniforms.uTime.value = time;
      material.uniforms.uEnergy.value = energy;
      sculpture.rotation.y = -.22 + x * .32 + Math.sin(time * .12) * .035;
      sculpture.rotation.x = .3 + y * .2;
      renderer.render(scene, camera);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      geometry.dispose(); material.dispose(); noiseMap.dispose(); renderer.dispose();
    },
  };
}
