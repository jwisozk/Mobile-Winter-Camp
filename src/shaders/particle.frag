uniform float uTime;

varying vec3 vColor;
varying float vAlpha;

void main() {
  // Круглая частица
  vec2 center = gl_PointCoord - 0.5;
  float dist = length(center);
  
  // Мягкий градиент к краям
  float alpha = 1.0 - smoothstep(0.0, 0.5, dist);
  alpha *= vAlpha;
  
  // Glow эффект
  float glow = exp(-dist * 4.0) * 0.8;
  vec3 glowColor = vColor * (1.0 + glow);
  
  // Мерцание
  float twinkle = sin(uTime * 8.0 + gl_PointCoord.x * 30.0) * 0.15 + 0.85;
  glowColor *= twinkle;
  
  gl_FragColor = vec4(glowColor, alpha);
}

