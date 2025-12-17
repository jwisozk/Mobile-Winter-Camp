import { SceneManager } from './scene/SceneManager.js';
import { Camera } from './scene/Camera.js';
import { Morphing } from './logo/Morphing.js';
import { ParticleSystem } from './particles/ParticleSystem.js';
import { LogoGeometry } from './logo/LogoGeometry.js';
import { TextGeometry } from './logo/TextGeometry.js';
import { SphereGeometry } from './logo/SphereGeometry.js';
import { LiquidGlass } from './liquidglass/LiquidGlass.js';

class App {
  constructor() {
    this.container = document.getElementById('canvas-container');
    
    // Инициализация сцены
    this.sceneManager = new SceneManager(this.container);
    this.camera = new Camera();
    this.sceneManager.setCamera(this.camera.instance);
    
    // Создаём геометрии
    this.logoGeometry = new LogoGeometry();
    const pointsCount = this.logoGeometry.getPointsCount();
    this.textGeometry = new TextGeometry(pointsCount);
    this.sphereGeometry = new SphereGeometry(pointsCount);
    
    // Создаём морфинг (с тремя состояниями)
    this.morphing = new Morphing();
    this.sceneManager.add(this.morphing.getMesh());
    
    // Создаём систему частиц (передаём все три геометрии)
    this.particleSystem = new ParticleSystem(this.sphereGeometry, this.logoGeometry, this.textGeometry);
    this.sceneManager.add(this.particleSystem.getMesh());
    
    // Создаём систему жидкого стекла (снег)
    this.liquidGlass = new LiquidGlass();
    this.sceneManager.add(this.liquidGlass.getMesh());
    
    // Режим анимации: 'particles' или 'liquidglass'
    this.currentMode = 'particles';
    
    // Время для анимации
    this.lastTime = performance.now();
    this.startTime = performance.now();
    
    // Привязка событий
    this.bindEvents();
    
    // Обновляем текст кнопок при старте
    this.updateButtonText();
    this.updateGlassButtonText();
    
    // Запуск анимации
    this.animate();
  }
  
  updateButtonText() {
    const morphBtn = document.getElementById('morphBtn');
    if (morphBtn) {
      if (this.currentMode === 'particles') {
        morphBtn.textContent = this.morphing.getNextStateName();
      } else {
        morphBtn.textContent = this.liquidGlass.getNextStateName();
      }
    }
  }
  
  switchMode() {
    if (this.currentMode === 'particles') {
      // Переключаемся на снег
      this.currentMode = 'liquidglass';
      
      // Синхронизируем состояние
      this.liquidGlass.syncState(
        this.morphing.currentState,
        this.morphing.fromState,
        this.morphing.toState,
        this.morphing.morphProgress
      );
      
      // Скрываем частицы, показываем снег
      this.morphing.getMesh().visible = false;
      this.particleSystem.getMesh().visible = false;
      this.liquidGlass.setVisible(true);
    } else {
      // Переключаемся на частицы
      this.currentMode = 'particles';
      
      // Синхронизируем состояние
      const currentState = this.liquidGlass.getCurrentState();
      this.morphing.currentState = currentState;
      this.morphing.fromState = this.liquidGlass.fromState;
      this.morphing.toState = this.liquidGlass.toState;
      this.morphing.morphProgress = this.liquidGlass.morphProgress;
      this.morphing.uniforms.uFromState.value = this.liquidGlass.fromState;
      this.morphing.uniforms.uToState.value = this.liquidGlass.toState;
      this.morphing.uniforms.uMorphProgress.value = this.liquidGlass.morphProgress;
      
      // Показываем частицы, скрываем снег
      this.morphing.getMesh().visible = true;
      this.particleSystem.getMesh().visible = true;
      this.liquidGlass.setVisible(false);
    }
    
    // Переключаем видимость градиентного фона
    const gradientBg = document.getElementById('sber-gradient-bg');
    if (gradientBg) {
      gradientBg.style.opacity = this.currentMode === 'liquidglass' ? '1' : '0';
    }
    
    this.updateButtonText();
    this.updateGlassButtonText();
  }
  
  updateGlassButtonText() {
    const glassBtn = document.getElementById('glassBtn');
    if (glassBtn) {
      // Показываем название режима, на который можно переключиться
      glassBtn.textContent = this.currentMode === 'particles' ? 'Снег' : 'Частицы';
    }
  }
  
  bindEvents() {
    // Кнопка переключения режима (снег / частицы)
    const glassBtn = document.getElementById('glassBtn');
    if (glassBtn) {
      glassBtn.addEventListener('click', () => {
        this.switchMode();
      });
    }
    
    // Кнопка морфинга
    const morphBtn = document.getElementById('morphBtn');
    if (morphBtn) {
      morphBtn.addEventListener('click', () => {
        if (this.currentMode === 'particles') {
          this.morphing.nextState();
        } else {
          this.liquidGlass.nextState();
        }
        this.updateButtonText();
      });
    }
    
    // Hover эффект на canvas
    this.container.addEventListener('mousemove', (e) => {
      const x = (e.clientX / window.innerWidth) * 2 - 1;
      const y = -(e.clientY / window.innerHeight) * 2 + 1;
      
      // Небольшое смещение камеры при движении мыши
      this.camera.setPosition(x * 0.3, y * 0.3, 4);
      
      // Hover эффект на логотипе
      const distance = Math.sqrt(x * x + y * y);
      const hoverValue = Math.max(0, 1 - distance);
      this.morphing.setHover(hoverValue);
      this.liquidGlass.setHover(hoverValue);
    });
    
    // Touch события для мобильных
    this.container.addEventListener('touchstart', () => {
      if (this.currentMode === 'particles') {
        this.morphing.nextState();
      } else {
        this.liquidGlass.nextState();
      }
      this.updateButtonText();
    });
  }
  
  animate() {
    requestAnimationFrame(() => this.animate());
    
    // Вычисляем время вручную
    const currentTime = performance.now();
    const deltaTime = Math.min(0.05, (currentTime - this.lastTime) / 1000);
    const time = (currentTime - this.startTime) / 1000;
    this.lastTime = currentTime;
    
    // Обновление компонентов
    this.camera.update(deltaTime);
    this.morphing.update(time, deltaTime);
    this.liquidGlass.update(time, deltaTime);
    
    // Передаём состояния морфинга в систему частиц
    this.particleSystem.update(
      time, 
      this.morphing.morphProgress, 
      this.morphing.fromState, 
      this.morphing.toState
    );
    
    // Вращение всей сцены для динамичности
    if (this.morphing.getMesh()) {
      this.morphing.getMesh().rotation.z = Math.sin(time * 0.1) * 0.05;
    }
    if (this.particleSystem.getMesh()) {
      this.particleSystem.getMesh().rotation.z = Math.sin(time * 0.15) * 0.03;
    }
    if (this.liquidGlass.getMesh()) {
      this.liquidGlass.getMesh().rotation.z = Math.sin(time * 0.12) * 0.04;
    }
    
    // Рендеринг
    this.sceneManager.render();
  }
}

// Запуск приложения
window.addEventListener('DOMContentLoaded', () => {
  new App();
});
