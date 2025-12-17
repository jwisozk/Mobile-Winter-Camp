import * as THREE from 'three';

export class LogoGeometry {
  constructor() {
    // Цвета Сбера
    this.colors = {
      blue: new THREE.Color(0x00A0E3),
      green: new THREE.Color(0x21A038),
      yellow: new THREE.Color(0xF0E800)
    };
    
    this.pointsCount = 18000;
    this.logoPoints = [];
    this.logoColors = [];
  }
  
  generateLogoPoints() {
    this.logoPoints = [];
    this.logoColors = [];
    
    // Генерируем точки для незамкнутого круга (дуга ~300 градусов)
    this.generateArcPoints();
    
    // Генерируем точки для галочки
    this.generateCheckmarkPoints();
    
    return {
      positions: this.logoPoints,
      colors: this.logoColors
    };
  }
  
  generateArcPoints() {
    const arcPoints = Math.floor(this.pointsCount * 0.6);
    const radius = 1.0;
    const thickness = 0.22;
    
    // Поворот круга по часовой стрелке для выравнивания с галочкой
    const rotationOffset = -Math.PI * 0.08;  // ~-14° (по часовой стрелке)
    
    // Дуга с разрывом в правой верхней части (как на логотипе Сбера)
    // Разрыв для галочки - от 10° до 70°
    const gapStart = Math.PI * 0.06 + rotationOffset;
    const gapEnd = Math.PI * 0.4 + rotationOffset;
    
    for (let i = 0; i < arcPoints; i++) {
      // Случайный угол, избегая gap
      let angle;
      const t = Math.random();
      
      // Распределяем точки по двум секторам, избегая разрыв
      if (t < 0.5) {
        // От конца разрыва до 360° (верхняя и левая часть)
        angle = gapEnd + (Math.PI * 2 - gapEnd + gapStart) * (t * 2);
      } else {
        // Нижняя часть
        angle = gapEnd + (Math.PI * 2 - gapEnd + gapStart) * ((t - 0.5) * 2);
      }
      
      // Случайная позиция в толщине дуги
      const r = radius + (Math.random() - 0.5) * thickness;
      
      const x = Math.cos(angle) * r;
      const y = Math.sin(angle) * r;
      const z = (Math.random() - 0.5) * 0.08;
      
      this.logoPoints.push(x, y, z);
      
      // Цвет зависит от позиции на дуге (без rotationOffset для сохранения градиента)
      const colorAngle = angle - rotationOffset;
      const color = this.getGradientColor(colorAngle);
      this.logoColors.push(color.r, color.g, color.b);
    }
  }
  
  generateCheckmarkPoints() {
    const checkPoints = Math.floor(this.pointsCount * 0.4);
    const thickness = 0.13;
    
    // Галочка как на логотипе Сбера:
    // Короткая часть идёт сверху-слева вниз к углу
    // Длинная часть идёт из угла вправо-вверх через разрыв
    
    const checkStart = new THREE.Vector2(-0.25, 0.15);   // Начало слева внутри круга
    const checkMiddle = new THREE.Vector2(0.0, -0.15);   // Угол галочки в центре (чуть ниже)
    const checkEnd = new THREE.Vector2(0.55, 0.35);      // Конец вправо-вверх через разрыв
    
    // Короткая часть галочки (~30% точек)
    const shortPartPoints = Math.floor(checkPoints * 0.3);
    for (let i = 0; i < shortPartPoints; i++) {
      const t = Math.random();
      const x = checkStart.x + (checkMiddle.x - checkStart.x) * t;
      const y = checkStart.y + (checkMiddle.y - checkStart.y) * t;
      
      // Добавляем толщину
      const offsetX = (Math.random() - 0.5) * thickness;
      const offsetY = (Math.random() - 0.5) * thickness;
      const z = (Math.random() - 0.5) * 0.06;
      
      this.logoPoints.push(x + offsetX, y + offsetY, z);
      
      // Галочка зелёная
      this.logoColors.push(
        this.colors.green.r,
        this.colors.green.g,
        this.colors.green.b
      );
    }
    
    // Длинная часть галочки (~70% точек)
    const longPartPoints = checkPoints - shortPartPoints;
    for (let i = 0; i < longPartPoints; i++) {
      const t = Math.random();
      const x = checkMiddle.x + (checkEnd.x - checkMiddle.x) * t;
      const y = checkMiddle.y + (checkEnd.y - checkMiddle.y) * t;
      
      // Толщина уменьшается к концу
      const thicknessFactor = 1.0 - t * 0.3;
      const offsetX = (Math.random() - 0.5) * thickness * thicknessFactor;
      const offsetY = (Math.random() - 0.5) * thickness * thicknessFactor;
      const z = (Math.random() - 0.5) * 0.06;
      
      this.logoPoints.push(x + offsetX, y + offsetY, z);
      
      // Галочка зелёная
      this.logoColors.push(
        this.colors.green.r,
        this.colors.green.g,
        this.colors.green.b
      );
    }
  }
  
  getGradientColor(angle) {
    // Нормализуем угол в диапазон [0, 2π]
    const normalizedAngle = ((angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    
    let color = new THREE.Color();
    
    // Верх (π/2 = 90°) - синий
    // Право (0° или 2π) - переход синий->зелёный
    // Низ (3π/2 = 270°) - жёлтый
    // Лево (π = 180°) - переход жёлтый->зелёный
    
    if (normalizedAngle >= 0 && normalizedAngle < Math.PI / 2) {
      // От правой стороны (0°) до верха (90°): зелёный -> синий
      const t = normalizedAngle / (Math.PI / 2);
      color.lerpColors(this.colors.green, this.colors.blue, t);
    }
    else if (normalizedAngle >= Math.PI / 2 && normalizedAngle < Math.PI) {
      // От верха (90°) до левой стороны (180°): синий -> зелёный
      const t = (normalizedAngle - Math.PI / 2) / (Math.PI / 2);
      color.lerpColors(this.colors.blue, this.colors.green, t);
    }
    else if (normalizedAngle >= Math.PI && normalizedAngle < Math.PI * 1.5) {
      // От левой стороны (180°) до низа (270°): зелёный -> жёлтый
      const t = (normalizedAngle - Math.PI) / (Math.PI / 2);
      color.lerpColors(this.colors.green, this.colors.yellow, t);
    }
    else {
      // От низа (270°) до правой стороны (360°): жёлтый -> зелёный
      const t = (normalizedAngle - Math.PI * 1.5) / (Math.PI / 2);
      color.lerpColors(this.colors.yellow, this.colors.green, t);
    }
    
    return color;
  }
  
  getPointsCount() {
    return this.pointsCount;
  }
}
