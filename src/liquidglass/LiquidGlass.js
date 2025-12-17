import * as THREE from 'three';
import { LogoGeometry } from '../logo/LogoGeometry.js';
import { TextGeometry } from '../logo/TextGeometry.js';
import { SphereGeometry } from '../logo/SphereGeometry.js';

// Вершинный шейдер с эффектом жидкого стекла
const vertexShader = `
uniform float uTime;
uniform float uMorphProgress;
uniform int uFromState;
uniform int uToState;
uniform float uHover;

attribute vec3 aSpherePosition;
attribute vec3 aLogoPosition;
attribute vec3 aTextPosition;
attribute float aRandom;

varying vec3 vPosition;
varying vec3 vNormal;
varying float vFresnel;
varying float vRandom;
varying vec2 vUv;

// Simplex noise functions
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

void main() {
  vUv = uv;
  vRandom = aRandom;
  
  float t = easeInOutCubic(uMorphProgress);
  
  // Морфинг между формами
  vec3 fromPos = getPositionForState(uFromState);
  vec3 toPos = getPositionForState(uToState);
  vec3 morphedPosition = mix(fromPos, toPos, t);
  
  // Жидкая деформация поверхности
  float noiseScale = 1.5;
  float noiseSpeed = 0.4;
  float noiseAmount = 0.08;
  
  float noise1 = snoise(vec3(morphedPosition.xy * noiseScale, uTime * noiseSpeed + aRandom * 10.0));
  float noise2 = snoise(vec3(morphedPosition.yz * noiseScale * 1.3, uTime * noiseSpeed * 0.8 + aRandom * 20.0));
  float noise3 = snoise(vec3(morphedPosition.xz * noiseScale * 0.9, uTime * noiseSpeed * 1.2 + aRandom * 30.0));
  
  vec3 noiseOffset = vec3(noise1, noise2, noise3) * noiseAmount;
  
  // Волнообразное движение
  float wave = sin(morphedPosition.x * 3.0 + uTime * 1.5) * cos(morphedPosition.y * 2.5 + uTime * 1.2) * 0.03;
  noiseOffset.z += wave;
  
  // Hover эффект
  vec3 hoverOffset = vec3(0.0, 0.0, uHover * 0.15);
  
  // Пульсация "дыхания"
  float breathe = sin(uTime * 0.8) * 0.02 + 1.0;
  
  vec3 finalPosition = (morphedPosition + noiseOffset + hoverOffset) * breathe;
  
  vPosition = finalPosition;
  
  // Вычисляем приблизительную нормаль
  vec3 tangent1 = normalize(vec3(1.0, 0.0, noise1 * 2.0));
  vec3 tangent2 = normalize(vec3(0.0, 1.0, noise2 * 2.0));
  vNormal = normalize(cross(tangent1, tangent2));
  
  // Fresnel для эффекта свечения краёв
  vec3 viewDirection = normalize(cameraPosition - finalPosition);
  vFresnel = pow(1.0 - abs(dot(viewDirection, vNormal)), 2.5);
  
  vec4 mvPosition = modelViewMatrix * vec4(finalPosition, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  
  // Размер точек для жидкого стекла (более крупные)
  float baseSize = 0.12;
  float randomSize = 0.04;
  gl_PointSize = (baseSize + aRandom * randomSize) * (300.0 / -mvPosition.z);
}
`;

// Фрагментный шейдер с эффектом жидкого стекла
const fragmentShader = `
uniform float uTime;
uniform float uMorphProgress;

varying vec3 vPosition;
varying vec3 vNormal;
varying float vFresnel;
varying float vRandom;
varying vec2 vUv;

// Цвета жидкого стекла (опалит)
vec3 colorBlue = vec3(0.4, 0.7, 1.0);
vec3 colorCyan = vec3(0.3, 0.9, 0.9);
vec3 colorGreen = vec3(0.4, 0.9, 0.6);
vec3 colorPurple = vec3(0.6, 0.4, 0.9);
vec3 colorPink = vec3(0.9, 0.5, 0.8);

void main() {
  vec2 center = gl_PointCoord - 0.5;
  float dist = length(center);
  
  if (dist > 0.5) discard;
  
  // Мягкий круговой градиент
  float alpha = 1.0 - smoothstep(0.2, 0.5, dist);
  
  // Переливающиеся цвета на основе позиции и времени
  float colorPhase = vPosition.x * 2.0 + vPosition.y * 1.5 + uTime * 0.3 + vRandom * 6.28;
  
  // Создаём плавные переходы между цветами
  float t1 = sin(colorPhase) * 0.5 + 0.5;
  float t2 = sin(colorPhase * 0.7 + 1.0) * 0.5 + 0.5;
  float t3 = sin(colorPhase * 1.3 + 2.0) * 0.5 + 0.5;
  
  vec3 color1 = mix(colorBlue, colorCyan, t1);
  vec3 color2 = mix(colorGreen, colorPurple, t2);
  vec3 baseColor = mix(color1, color2, t3);
  
  // Добавляем розоватый оттенок по краям через Fresnel
  baseColor = mix(baseColor, colorPink, vFresnel * 0.4);
  
  // Внутреннее свечение
  float innerGlow = exp(-dist * 4.0) * 0.6;
  baseColor += vec3(0.2, 0.3, 0.4) * innerGlow;
  
  // Краевое свечение (Fresnel)
  float edgeGlow = vFresnel * 0.8;
  baseColor += vec3(0.5, 0.7, 1.0) * edgeGlow;
  
  // Блики "стекла"
  float highlight = pow(max(0.0, 1.0 - dist * 2.5), 4.0) * 0.5;
  baseColor += vec3(1.0) * highlight;
  
  // Мерцание
  float shimmer = sin(uTime * 4.0 + vRandom * 20.0 + vPosition.x * 10.0) * 0.1 + 0.9;
  baseColor *= shimmer;
  
  // Прозрачность жидкого стекла
  float glassAlpha = alpha * (0.6 + innerGlow * 0.4);
  glassAlpha *= 0.85; // Общая полупрозрачность
  
  gl_FragColor = vec4(baseColor, glassAlpha);
}
`;

export class LiquidGlass {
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
      blending: THREE.AdditiveBlending
    });
    
    this.mesh = new THREE.Points(geometry, material);
    this.mesh.visible = false; // Изначально скрыт
  }
  
  // Переключение на следующее состояние
  nextState() {
    const nextState = (this.currentState + 1) % 3;
    
    this.fromState = this.currentState;
    this.toState = nextState;
    this.morphProgress = 0;
    this.targetMorphProgress = 1;
    this.isTransitioning = true;
    
    this.uniforms.uFromState.value = this.fromState;
    this.uniforms.uToState.value = this.toState;
    
    this.currentState = nextState;
  }
  
  // Синхронизация состояния с другой анимацией
  syncState(state, fromState, toState, morphProgress) {
    this.currentState = state;
    this.fromState = fromState;
    this.toState = toState;
    this.morphProgress = morphProgress;
    this.targetMorphProgress = morphProgress;
    
    if (this.uniforms) {
      this.uniforms.uFromState.value = fromState;
      this.uniforms.uToState.value = toState;
      this.uniforms.uMorphProgress.value = morphProgress;
    }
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
  
  setVisible(visible) {
    if (this.mesh) {
      this.mesh.visible = visible;
    }
  }
  
  getMesh() {
    return this.mesh;
  }
  
  getCurrentState() {
    return this.currentState;
  }
}
