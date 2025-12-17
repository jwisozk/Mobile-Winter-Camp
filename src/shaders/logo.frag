uniform float uTime;

varying vec3 vColor;
varying float vAlpha;
varying vec2 vUv;

void main() {
  // Круглая частица с мягкими краями
  vec2 center = gl_PointCoord - 0.5;
  float dist = length(center);
  
  // Мягкий круг с glow эффектом
  float alpha = 1.0 - smoothstep(0.0, 0.5, dist);
  alpha *= vAlpha;
  
  // Glow эффект
  float glow = exp(-dist * 3.0) * 0.5;
  
  // Финальный цвет с glow
  vec3 finalColor = vColor + vColor * glow;
  
  // Добавляем легкое мерцание
  float sparkle = sin(uTime * 5.0 + gl_PointCoord.x * 20.0) * 0.1 + 0.9;
  finalColor *= sparkle;
  
  gl_FragColor = vec4(finalColor, alpha);
}

