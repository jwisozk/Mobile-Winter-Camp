import * as THREE from 'three';

export class Camera {
  constructor() {
    this.camera = new THREE.PerspectiveCamera(
      60, 
      window.innerWidth / window.innerHeight,
      0.1,
      100
    );
    
    this.camera.position.set(0, 0, 4);
    this.camera.lookAt(0, 0, 0);
    
    // Для плавного движения камеры
    this.targetPosition = new THREE.Vector3(0, 0, 4);
    this.currentPosition = new THREE.Vector3(0, 0, 4);
    
    this.handleResize();
    window.addEventListener('resize', () => this.handleResize());
  }
  
  handleResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
  }
  
  update(deltaTime) {
    // Плавная интерполяция позиции камеры
    this.currentPosition.lerp(this.targetPosition, deltaTime * 2);
    this.camera.position.copy(this.currentPosition);
  }
  
  setPosition(x, y, z) {
    this.targetPosition.set(x, y, z);
  }
  
  get instance() {
    return this.camera;
  }
}

