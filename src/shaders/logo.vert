uniform float uTime;
uniform float uMorphProgress;
uniform float uHover;

attribute vec3 aTargetPosition;
attribute float aRandom;
attribute vec3 aColor;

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

// Easing function
float easeInOutCubic(float t) {
  return t < 0.5 ? 4.0 * t * t * t : 1.0 - pow(-2.0 * t + 2.0, 3.0) / 2.0;
}

void main() {
  vColor = aColor;
  vUv = uv;
  
  // Морфинг между позициями
  float morphT = easeInOutCubic(uMorphProgress);
  vec3 morphedPosition = mix(position, aTargetPosition, morphT);
  
  // Добавляем noise для органичного движения
  float noiseScale = 0.5;
  float noiseSpeed = 0.3;
  vec3 noiseOffset = vec3(
    snoise(vec3(position.xy * noiseScale, uTime * noiseSpeed + aRandom * 10.0)),
    snoise(vec3(position.yz * noiseScale, uTime * noiseSpeed + aRandom * 20.0)),
    snoise(vec3(position.xz * noiseScale, uTime * noiseSpeed + aRandom * 30.0))
  ) * 0.15;
  
  // Усиливаем noise во время морфинга
  float morphNoise = sin(uMorphProgress * 3.14159) * 0.3;
  noiseOffset *= (1.0 + morphNoise * 2.0);
  
  // Hover эффект
  vec3 hoverOffset = vec3(0.0, 0.0, uHover * 0.2);
  
  vec3 finalPosition = morphedPosition + noiseOffset + hoverOffset;
  
  // Пульсация
  float pulse = 1.0 + sin(uTime * 2.0 + aRandom * 6.28) * 0.02;
  finalPosition *= pulse;
  
  vAlpha = 1.0 - morphNoise * 0.3;
  
  vec4 mvPosition = modelViewMatrix * vec4(finalPosition, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  gl_PointSize = (4.0 + aRandom * 3.0) * (300.0 / -mvPosition.z);
}

