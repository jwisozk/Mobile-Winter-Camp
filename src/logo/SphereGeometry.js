import * as THREE from 'three';

export class SphereGeometry {
  constructor(pointsCount) {
    // Цвета Сбера
    this.colors = {
      blue: new THREE.Color(0x00A0E3),
      green: new THREE.Color(0x21A038),
      yellow: new THREE.Color(0xF0E800)
    };
    
    this.pointsCount = pointsCount;
    this.spherePoints = [];
    this.sphereColors = [];
  }
  
  generateSpherePoints() {
    this.spherePoints = [];
    this.sphereColors = [];
    
    const radius = 0.8;
    
    for (let i = 0; i < this.pointsCount; i++) {
      // Равномерное распределение точек по сфере (Fibonacci sphere)
      const phi = Math.acos(1 - 2 * (i + 0.5) / this.pointsCount);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      
      // Добавляем небольшой разброс для более органичного вида
      const r = radius * (0.95 + Math.random() * 0.1);
      
      const x = r * Math.sin(phi) * Math.cos(theta);
      const y = r * Math.sin(phi) * Math.sin(theta);
      const z = r * Math.cos(phi);
      
      this.spherePoints.push(x, y, z);
      
      // Цвет зависит от высоты (y координаты)
      // Верх - синий, середина - зелёный, низ - жёлтый
      const color = this.getGradientColor(y, radius);
      this.sphereColors.push(color.r, color.g, color.b);
    }
    
    return {
      positions: this.spherePoints,
      colors: this.sphereColors
    };
  }
  
  getGradientColor(y, radius) {
    // Нормализуем y от -1 до 1
    const normalizedY = y / radius;
    
    let color = new THREE.Color();
    
    if (normalizedY > 0) {
      // Верхняя половина: синий -> зелёный
      const t = normalizedY;
      color.lerpColors(this.colors.green, this.colors.blue, t);
    } else {
      // Нижняя половина: зелёный -> жёлтый
      const t = -normalizedY;
      color.lerpColors(this.colors.green, this.colors.yellow, t);
    }
    
    return color;
  }
}

