import * as THREE from 'three';

export class TextGeometry {
  constructor(pointsCount) {
    this.pointsCount = pointsCount;
    this.colors = {
      blue: new THREE.Color(0x00A0E3),
      green: new THREE.Color(0x21A038),
      yellow: new THREE.Color(0xF0E800)
    };
  }
  
  generateTextPoints() {
    const positions = [];
    const colors = [];
    
    // Генерируем точки для букв "СБЕР" с высокой плотностью
    const letters = this.generateLetterPaths();
    
    // Больше точек на букву для чёткости
    const pointsPerLetter = Math.floor(this.pointsCount / letters.length);
    
    letters.forEach((letter, letterIndex) => {
      const letterPoints = this.samplePointsFromPath(letter, pointsPerLetter);
      
      letterPoints.forEach(point => {
        positions.push(point.x, point.y, point.z);
        
        // Градиент внутри каждой буквы (синий вверху, зелёный в середине, жёлтый внизу)
        // Нормализуем Y позицию точки для определения цвета
        const normalizedY = (point.y + 0.5) / 1.0; // от 0 (низ) до 1 (верх)
        const color = new THREE.Color();
        
        if (normalizedY > 0.6) {
          // Верх - синий к зелёному
          const t = (normalizedY - 0.6) / 0.4;
          color.lerpColors(this.colors.green, this.colors.blue, t);
        } else if (normalizedY > 0.3) {
          // Середина - зелёный
          color.copy(this.colors.green);
        } else {
          // Низ - зелёный к жёлтому
          const t = 1 - (normalizedY / 0.3);
          color.lerpColors(this.colors.green, this.colors.yellow, t);
        }
        
        colors.push(color.r, color.g, color.b);
      });
    });
    
    // Добавляем остаточные точки
    while (positions.length / 3 < this.pointsCount) {
      const idx = Math.floor(Math.random() * (positions.length / 3)) * 3;
      positions.push(
        positions[idx] + (Math.random() - 0.5) * 0.01,
        positions[idx + 1] + (Math.random() - 0.5) * 0.01,
        positions[idx + 2]
      );
      colors.push(colors[idx], colors[idx + 1], colors[idx + 2]);
    }
    
    return {
      positions: positions.slice(0, this.pointsCount * 3),
      colors: colors.slice(0, this.pointsCount * 3)
    };
  }
  
  generateLetterPaths() {
    // Буквы широко расставлены и хорошо читаемы
    const scale = 0.5;
    const spacing = 0.85;
    const startX = -1.3;
    
    return [
      this.generateLetterS(startX, 0, scale),           // С
      this.generateLetterB_rus(startX + spacing, 0, scale),     // Б
      this.generateLetterE_rus(startX + spacing * 2, 0, scale), // Е
      this.generateLetterR_rus(startX + spacing * 3, 0, scale)  // Р
    ];
  }
  
  // Буква С (русская) - открытая дуга
  generateLetterS(x, y, scale) {
    const points = [];
    const segments = 60;
    const strokeWidth = scale * 0.22;
    
    // Основная дуга буквы С
    for (let i = 0; i < segments; i++) {
      const t = i / (segments - 1);
      const angle = (Math.PI * 0.35) + (Math.PI * 1.3) * t;
      
      // Внешний контур
      for (let j = 0; j < 4; j++) {
        const offset = (j / 3) * strokeWidth - strokeWidth / 2;
        points.push({
          x: x + Math.cos(angle) * (scale + offset),
          y: y + Math.sin(angle) * (scale + offset)
        });
      }
    }
    
    return { points, thickness: 0.04 };
  }
  
  // Буква Б (русская) - с характерной верхней перекладиной
  generateLetterB_rus(x, y, scale) {
    const points = [];
    const strokeWidth = scale * 0.2;
    
    // Вертикальная линия слева (от верха до низа)
    for (let i = 0; i < 30; i++) {
      const t = i / 29;
      for (let j = 0; j < 3; j++) {
        const offset = (j / 2) * strokeWidth - strokeWidth / 2;
        points.push({
          x: x - scale * 0.45 + offset,
          y: y + scale - t * scale * 2
        });
      }
    }
    
    // ВЕРХНЯЯ ГОРИЗОНТАЛЬНАЯ ПЕРЕКЛАДИНА (характерная для Б)
    // Она длинная и идёт вправо от верха вертикальной линии
    for (let i = 0; i < 25; i++) {
      const t = i / 24;
      for (let j = 0; j < 3; j++) {
        const offset = (j / 2) * strokeWidth - strokeWidth / 2;
        points.push({
          x: x - scale * 0.45 + t * scale * 0.95,
          y: y + scale + offset
        });
      }
    }
    
    // Средняя горизонтальная линия (соединяет с нижней выпуклостью)
    for (let i = 0; i < 15; i++) {
      const t = i / 14;
      for (let j = 0; j < 3; j++) {
        const offset = (j / 2) * strokeWidth - strokeWidth / 2;
        points.push({
          x: x - scale * 0.45 + t * scale * 0.5,
          y: y + scale * 0.1 + offset
        });
      }
    }
    
    // Нижняя полудуга (выпуклость, как у Б)
    for (let i = 0; i < 35; i++) {
      const t = i / 34;
      const angle = Math.PI / 2 - Math.PI * t;
      for (let j = 0; j < 3; j++) {
        const offset = (j / 2) * strokeWidth - strokeWidth / 2;
        points.push({
          x: x + scale * 0.05 + Math.cos(angle) * (scale * 0.5 + offset),
          y: y - scale * 0.45 + Math.sin(angle) * (scale * 0.55 + offset)
        });
      }
    }
    
    return { points, thickness: 0.03 };
  }
  
  // Буква Е (русская)
  generateLetterE_rus(x, y, scale) {
    const points = [];
    const strokeWidth = scale * 0.2;
    
    // Вертикальная линия слева
    for (let i = 0; i < 30; i++) {
      const t = i / 29;
      for (let j = 0; j < 3; j++) {
        const offset = (j / 2) * strokeWidth - strokeWidth / 2;
        points.push({
          x: x - scale * 0.4 + offset,
          y: y + scale - t * scale * 2
        });
      }
    }
    
    // Верхняя горизонтальная
    for (let i = 0; i < 20; i++) {
      const t = i / 19;
      for (let j = 0; j < 3; j++) {
        const offset = (j / 2) * strokeWidth - strokeWidth / 2;
        points.push({
          x: x - scale * 0.4 + t * scale * 0.9,
          y: y + scale + offset
        });
      }
    }
    
    // Средняя горизонтальная
    for (let i = 0; i < 18; i++) {
      const t = i / 17;
      for (let j = 0; j < 3; j++) {
        const offset = (j / 2) * strokeWidth - strokeWidth / 2;
        points.push({
          x: x - scale * 0.4 + t * scale * 0.7,
          y: y + offset
        });
      }
    }
    
    // Нижняя горизонтальная
    for (let i = 0; i < 20; i++) {
      const t = i / 19;
      for (let j = 0; j < 3; j++) {
        const offset = (j / 2) * strokeWidth - strokeWidth / 2;
        points.push({
          x: x - scale * 0.4 + t * scale * 0.9,
          y: y - scale + offset
        });
      }
    }
    
    return { points, thickness: 0.03 };
  }
  
  // Буква Р (русская)
  generateLetterR_rus(x, y, scale) {
    const points = [];
    const strokeWidth = scale * 0.2;
    
    // Вертикальная линия слева
    for (let i = 0; i < 30; i++) {
      const t = i / 29;
      for (let j = 0; j < 3; j++) {
        const offset = (j / 2) * strokeWidth - strokeWidth / 2;
        points.push({
          x: x - scale * 0.4 + offset,
          y: y + scale - t * scale * 2
        });
      }
    }
    
    // Верхняя горизонтальная
    for (let i = 0; i < 12; i++) {
      const t = i / 11;
      for (let j = 0; j < 3; j++) {
        const offset = (j / 2) * strokeWidth - strokeWidth / 2;
        points.push({
          x: x - scale * 0.4 + t * scale * 0.5,
          y: y + scale + offset
        });
      }
    }
    
    // Полудуга (голова Р)
    for (let i = 0; i < 30; i++) {
      const t = i / 29;
      const angle = Math.PI / 2 - Math.PI * t;
      for (let j = 0; j < 3; j++) {
        const offset = (j / 2) * strokeWidth - strokeWidth / 2;
        points.push({
          x: x + scale * 0.05 + Math.cos(angle) * (scale * 0.45 + offset),
          y: y + scale * 0.5 + Math.sin(angle) * (scale * 0.5 + offset)
        });
      }
    }
    
    // Соединение к вертикали
    for (let i = 0; i < 10; i++) {
      const t = i / 9;
      for (let j = 0; j < 3; j++) {
        const offset = (j / 2) * strokeWidth - strokeWidth / 2;
        points.push({
          x: x - scale * 0.4 + t * scale * 0.45,
          y: y + offset
        });
      }
    }
    
    return { points, thickness: 0.03 };
  }
  
  samplePointsFromPath(letter, count) {
    const result = [];
    const { points, thickness } = letter;
    
    for (let i = 0; i < count; i++) {
      const idx = Math.floor(Math.random() * points.length);
      const point = points[idx];
      
      // Минимальное смещение для чёткости
      const angle = Math.random() * Math.PI * 2;
      const radius = Math.random() * thickness;
      
      result.push({
        x: point.x + Math.cos(angle) * radius,
        y: point.y + Math.sin(angle) * radius,
        z: (Math.random() - 0.5) * 0.02
      });
    }
    
    return result;
  }
}
