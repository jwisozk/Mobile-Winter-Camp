import * as THREE from 'three';
import { LogoGeometry } from './LogoGeometry.js';
import { TextGeometry } from './TextGeometry.js';
import { SphereGeometry } from './SphereGeometry.js';

// Вершинный шейдер с поддержкой прямых переходов между состояниями
const vertexShader = `
uniform float uTime;
uniform float uMorphProgress;  // 0 to 1 для текущего перехода
uniform int uFromState;        // 0 = sphere, 1 = logo, 2 = text
uniform int uToState;          // 0 = sphere, 1 = logo, 2 = text
uniform float uHover;

attribute vec3 aSpherePosition;
attribute vec3 aLogoPosition;
attribute vec3 aTextPosition;
attribute vec3 aSphereColor;
attribute vec3 aLogoColor;
attribute vec3 aTextColor;
attribute float aRandom;

varying vec3 vColor;
varying float vAlpha;
varying vec2 vUv;

// Simplex noise function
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
  vUv = uv;
  
  float t = easeInOutCubic(uMorphProgress);
  
  // Получаем позиции и цвета для начального и конечного состояний
  vec3 fromPos = getPositionForState(uFromState);
  vec3 toPos = getPositionForState(uToState);
  vec3 fromColor = getColorForState(uFromState);
  vec3 toColor = getColorForState(uToState);
  
  // Интерполяция
  vec3 morphedPosition = mix(fromPos, toPos, t);
  vec3 morphedColor = mix(fromColor, toColor, t);
  
  vColor = morphedColor;
  
  // Noise
  float noiseAmount = 0.03;
  float noiseScale = 0.3;
  float noiseSpeed = 0.2;
  vec3 noiseOffset = vec3(
    snoise(vec3(aSpherePosition.xy * noiseScale, uTime * noiseSpeed + aRandom * 10.0)),
    snoise(vec3(aSpherePosition.yz * noiseScale, uTime * noiseSpeed + aRandom * 20.0)),
    snoise(vec3(aSpherePosition.xz * noiseScale, uTime * noiseSpeed + aRandom * 30.0))
  ) * noiseAmount;
  
  // Hover эффект
  vec3 hoverOffset = vec3(0.0, 0.0, uHover * 0.1);
  
  vec3 finalPosition = morphedPosition + noiseOffset + hoverOffset;
  
  // Пульсация
  float pulse = 1.0 + sin(uTime * 2.0 + aRandom * 6.28) * 0.01;
  finalPosition *= pulse;
  
  vAlpha = 1.0;
  
  vec4 mvPosition = modelViewMatrix * vec4(finalPosition, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  
  // Размер частиц
  float baseSize = 0.05;
  float randomSize = 0.02;
  gl_PointSize = (baseSize + aRandom * randomSize) * (300.0 / -mvPosition.z);
}
`;

// Фрагментный шейдер
const fragmentShader = `
uniform float uTime;
uniform float uMorphProgress;

varying vec3 vColor;
varying float vAlpha;
varying vec2 vUv;

void main() {
  vec2 center = gl_PointCoord - 0.5;
  float dist = length(center);
  
  if (dist > 0.5) discard;
  
  float alpha = 1.0 - smoothstep(0.35, 0.5, dist);
  alpha *= vAlpha;
  
  float glow = exp(-dist * 4.0) * 0.5;
  vec3 finalColor = vColor * 1.8 * (1.0 + glow);
  
  gl_FragColor = vec4(finalColor, alpha);
}
`;

export class Morphing {
  constructor() {
    this.logoGeometry = new LogoGeometry();
    const pointsCount = this.logoGeometry.getPointsCount();
    this.textGeometry = new TextGeometry(pointsCount);
    this.sphereGeometry = new SphereGeometry(pointsCount);
    
    // Состояния: 0 = sphere, 1 = logo, 2 = text
    this.currentState = 0;
    this.fromState = 0;
    this.toState = 0;
    this.morphProgress = 0;
    this.targetMorphProgress = 0;
    this.isTransitioning = false;
    
    this.mesh = null;
    this.uniforms = null;
    
    this.init();
  }
  
  init() {
    const sphereData = this.sphereGeometry.generateSpherePoints();
    const logoData = this.logoGeometry.generateLogoPoints();
    const textData = this.textGeometry.generateTextPoints();
    
    const pointsCount = this.logoGeometry.getPointsCount();
    
    const geometry = new THREE.BufferGeometry();
    
    // Позиции для трёх состояний
    geometry.setAttribute('aSpherePosition', new THREE.BufferAttribute(new Float32Array(sphereData.positions), 3));
    geometry.setAttribute('aLogoPosition', new THREE.BufferAttribute(new Float32Array(logoData.positions), 3));
    geometry.setAttribute('aTextPosition', new THREE.BufferAttribute(new Float32Array(textData.positions), 3));
    
    // Цвета для трёх состояний
    geometry.setAttribute('aSphereColor', new THREE.BufferAttribute(new Float32Array(sphereData.colors), 3));
    geometry.setAttribute('aLogoColor', new THREE.BufferAttribute(new Float32Array(logoData.colors), 3));
    geometry.setAttribute('aTextColor', new THREE.BufferAttribute(new Float32Array(textData.colors), 3));
    
    // Начальные позиции = сфера
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(sphereData.positions), 3));
    
    // Случайные значения
    const randoms = new Float32Array(pointsCount);
    for (let i = 0; i < pointsCount; i++) {
      randoms[i] = Math.random();
    }
    geometry.setAttribute('aRandom', new THREE.BufferAttribute(randoms, 1));
    
    // UV координаты
    const uvs = new Float32Array(pointsCount * 2);
    for (let i = 0; i < pointsCount; i++) {
      uvs[i * 2] = Math.random();
      uvs[i * 2 + 1] = Math.random();
    }
    geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    
    this.uniforms = {
      uTime: { value: 0 },
      uMorphProgress: { value: 0 },
      uFromState: { value: 0 },
      uToState: { value: 0 },
      uHover: { value: 0 }
    };
    
    const material = new THREE.ShaderMaterial({
      vertexShader: vertexShader,
      fragmentShader: fragmentShader,
      uniforms: this.uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending
    });
    
    this.mesh = new THREE.Points(geometry, material);
  }
  
  // Переключение на следующее состояние
  nextState() {
    const nextState = (this.currentState + 1) % 3;
    
    // Устанавливаем переход
    this.fromState = this.currentState;
    this.toState = nextState;
    this.morphProgress = 0;
    this.targetMorphProgress = 1;
    this.isTransitioning = true;
    
    // Обновляем uniforms
    this.uniforms.uFromState.value = this.fromState;
    this.uniforms.uToState.value = this.toState;
    
    this.currentState = nextState;
  }
  
  getStateName() {
    const names = ['Шар', 'Логотип', 'Текст'];
    return names[this.currentState];
  }
  
  getNextStateName() {
    const nextState = (this.currentState + 1) % 3;
    const names = ['Шар', 'Логотип', 'Текст'];
    return names[nextState];
  }
  
  update(time, deltaTime) {
    if (!this.uniforms) return;
    
    this.uniforms.uTime.value = time;
    
    if (this.isTransitioning) {
      const morphSpeed = 2.5;
      const diff = this.targetMorphProgress - this.morphProgress;
      this.morphProgress += diff * deltaTime * morphSpeed;
      
      if (Math.abs(diff) < 0.01) {
        this.morphProgress = this.targetMorphProgress;
        this.isTransitioning = false;
        // После завершения перехода, устанавливаем from = to для статичного отображения
        this.fromState = this.toState;
        this.uniforms.uFromState.value = this.fromState;
      }
    }
    
    this.uniforms.uMorphProgress.value = this.morphProgress;
  }
  
  setHover(value) {
    if (this.uniforms) {
      this.uniforms.uHover.value = value;
    }
  }
  
  getMesh() {
    return this.mesh;
  }
  
  getCurrentState() {
    return this.currentState;
  }
}
