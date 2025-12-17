import * as THREE from 'three';

const particleVertexShader = `
uniform float uTime;
uniform float uMorphProgress;
uniform int uFromState;
uniform int uToState;

attribute float aSize;
attribute float aRandom;
attribute float aSpeed;
attribute vec3 aSpherePosition;
attribute vec3 aLogoPosition;
attribute vec3 aTextPosition;
attribute vec3 aSphereColor;
attribute vec3 aLogoColor;
attribute vec3 aTextColor;

varying vec3 vColor;
varying float vAlpha;

vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x*34.0)+1.0)*x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v) {
  const vec2 C = vec2(1.0/6.0, 1.0/3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i  = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod289(i);
  vec4 p = permute(permute(permute(
    i.z + vec4(0.0, i1.z, i2.z, 1.0))
    + i.y + vec4(0.0, i1.y, i2.y, 1.0))
    + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ *ns.x + ns.yyyy;
  vec4 y = y_ *ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0)*2.0 + 1.0;
  vec4 s1 = floor(b1)*2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
  p0 *= norm.x;
  p1 *= norm.y;
  p2 *= norm.z;
  p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
}

float easeInOutCubic(float t) {
  return t < 0.5 ? 4.0 * t * t * t : 1.0 - pow(-2.0 * t + 2.0, 3.0) / 2.0;
}

vec3 getPositionForState(int state) {
  if (state == 0) return aSpherePosition;
  if (state == 1) return aLogoPosition;
  return aTextPosition;
}

vec3 getColorForState(int state) {
  if (state == 0) return aSphereColor;
  if (state == 1) return aLogoColor;
  return aTextColor;
}

void main() {
  float t = easeInOutCubic(uMorphProgress);
  vec3 fromPos = getPositionForState(uFromState);
  vec3 toPos = getPositionForState(uToState);
  vec3 fromColor = getColorForState(uFromState);
  vec3 toColor = getColorForState(uToState);
  vec3 morphedPos = mix(fromPos, toPos, t);
  vColor = mix(fromColor, toColor, t);
  float angle = uTime * aSpeed + aRandom * 6.28318;
  float radius = 0.1 + aRandom * 0.15;
  vec3 orbitOffset = vec3(cos(angle) * radius, sin(angle) * radius, sin(angle * 0.5) * radius * 0.5);
  float noiseVal = snoise(vec3(aSpherePosition.xy, uTime * 0.2 + aRandom * 100.0));
  vec3 noiseOffset = vec3(noiseVal * 0.1);
  float morphScatter = sin(uMorphProgress * 3.14159) * 0.5;
  vec3 scatterOffset = normalize(aSpherePosition - vec3(0.0)) * morphScatter * aRandom;
  vec3 finalPosition = morphedPos + orbitOffset + noiseOffset + scatterOffset;
  vAlpha = 0.5 + sin(uTime * 3.0 + aRandom * 10.0) * 0.2;
  vAlpha *= (1.0 - morphScatter * 0.5);
  vec4 mvPosition = modelViewMatrix * vec4(finalPosition, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  float sizeMultiplier = 0.4;
  gl_PointSize = aSize * sizeMultiplier * (200.0 / -mvPosition.z);
}
`;

const particleFragmentShader = `
uniform float uTime;
varying vec3 vColor;
varying float vAlpha;

void main() {
  vec2 center = gl_PointCoord - 0.5;
  float dist = length(center);
  if (dist > 0.5) discard;
  float alpha = 1.0 - smoothstep(0.0, 0.5, dist);
  alpha *= vAlpha * 0.4;
  float glow = exp(-dist * 5.0) * 0.2;
  vec3 glowColor = vColor * (0.8 + glow);
  float twinkle = sin(uTime * 6.0 + gl_PointCoord.x * 20.0) * 0.1 + 0.9;
  glowColor *= twinkle;
  gl_FragColor = vec4(glowColor, alpha);
}
`;

export class ParticleSystem {
  constructor(sphereGeometry, logoGeometry, textGeometry) {
    this.sphereGeometry = sphereGeometry;
    this.logoGeometry = logoGeometry;
    this.textGeometry = textGeometry;
    this.particleCount = 800;
    this.mesh = null;
    this.uniforms = null;
    this.init();
  }
  
  init() {
    const sphereData = this.sphereGeometry.generateSpherePoints();
    const logoData = this.logoGeometry.generateLogoPoints();
    const textData = this.textGeometry.generateTextPoints();
    
    const geometry = new THREE.BufferGeometry();
    const spherePositions = new Float32Array(this.particleCount * 3);
    const logoPositions = new Float32Array(this.particleCount * 3);
    const textPositions = new Float32Array(this.particleCount * 3);
    const sphereColors = new Float32Array(this.particleCount * 3);
    const logoColors = new Float32Array(this.particleCount * 3);
    const textColors = new Float32Array(this.particleCount * 3);
    const sizes = new Float32Array(this.particleCount);
    const randoms = new Float32Array(this.particleCount);
    const speeds = new Float32Array(this.particleCount);
    
    const spreadFactor = 1.3;
    
    for (let i = 0; i < this.particleCount; i++) {
      const sphereIdx = Math.floor(Math.random() * (sphereData.positions.length / 3)) * 3;
      const logoIdx = Math.floor(Math.random() * (logoData.positions.length / 3)) * 3;
      const textIdx = Math.floor(Math.random() * (textData.positions.length / 3)) * 3;
      
      spherePositions[i * 3] = sphereData.positions[sphereIdx] * spreadFactor + (Math.random() - 0.5) * 0.3;
      spherePositions[i * 3 + 1] = sphereData.positions[sphereIdx + 1] * spreadFactor + (Math.random() - 0.5) * 0.3;
      spherePositions[i * 3 + 2] = (Math.random() - 0.5) * 0.5;
      
      logoPositions[i * 3] = logoData.positions[logoIdx] * spreadFactor + (Math.random() - 0.5) * 0.3;
      logoPositions[i * 3 + 1] = logoData.positions[logoIdx + 1] * spreadFactor + (Math.random() - 0.5) * 0.3;
      logoPositions[i * 3 + 2] = (Math.random() - 0.5) * 0.5;
      
      textPositions[i * 3] = textData.positions[textIdx] * spreadFactor + (Math.random() - 0.5) * 0.3;
      textPositions[i * 3 + 1] = textData.positions[textIdx + 1] * spreadFactor + (Math.random() - 0.5) * 0.3;
      textPositions[i * 3 + 2] = (Math.random() - 0.5) * 0.5;
      
      sphereColors[i * 3] = Math.min(1, sphereData.colors[sphereIdx] * 1.2);
      sphereColors[i * 3 + 1] = Math.min(1, sphereData.colors[sphereIdx + 1] * 1.2);
      sphereColors[i * 3 + 2] = Math.min(1, sphereData.colors[sphereIdx + 2] * 1.2);
      
      logoColors[i * 3] = Math.min(1, logoData.colors[logoIdx] * 1.2);
      logoColors[i * 3 + 1] = Math.min(1, logoData.colors[logoIdx + 1] * 1.2);
      logoColors[i * 3 + 2] = Math.min(1, logoData.colors[logoIdx + 2] * 1.2);
      
      textColors[i * 3] = Math.min(1, textData.colors[textIdx] * 1.2);
      textColors[i * 3 + 1] = Math.min(1, textData.colors[textIdx + 1] * 1.2);
      textColors[i * 3 + 2] = Math.min(1, textData.colors[textIdx + 2] * 1.2);
      
      sizes[i] = 2 + Math.random() * 6;
      randoms[i] = Math.random();
      speeds[i] = 0.3 + Math.random() * 0.7;
    }
    
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(spherePositions), 3));
    geometry.setAttribute('aSpherePosition', new THREE.BufferAttribute(spherePositions, 3));
    geometry.setAttribute('aLogoPosition', new THREE.BufferAttribute(logoPositions, 3));
    geometry.setAttribute('aTextPosition', new THREE.BufferAttribute(textPositions, 3));
    geometry.setAttribute('aSphereColor', new THREE.BufferAttribute(sphereColors, 3));
    geometry.setAttribute('aLogoColor', new THREE.BufferAttribute(logoColors, 3));
    geometry.setAttribute('aTextColor', new THREE.BufferAttribute(textColors, 3));
    geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geometry.setAttribute('aRandom', new THREE.BufferAttribute(randoms, 1));
    geometry.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
    
    this.uniforms = {
      uTime: { value: 0 },
      uMorphProgress: { value: 0 },
      uFromState: { value: 0 },
      uToState: { value: 0 }
    };
    
    const material = new THREE.ShaderMaterial({
      vertexShader: particleVertexShader,
      fragmentShader: particleFragmentShader,
      uniforms: this.uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    
    this.mesh = new THREE.Points(geometry, material);
  }
  
  update(time, morphProgress, fromState, toState) {
    if (!this.uniforms) return;
    this.uniforms.uTime.value = time;
    this.uniforms.uMorphProgress.value = morphProgress;
    this.uniforms.uFromState.value = fromState;
    this.uniforms.uToState.value = toState;
  }
  
  getMesh() {
    return this.mesh;
  }
}
