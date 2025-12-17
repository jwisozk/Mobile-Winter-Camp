import * as THREE from 'three';

export class SceneManager {
  constructor(container) {
    this.container = container;
    this.scene = new THREE.Scene();
    this.clock = new THREE.Clock();
    
    this.initRenderer();
    this.initLights();
    this.handleResize();
    
    window.addEventListener('resize', () => this.handleResize());
  }
  
  initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
    
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    
    this.container.appendChild(this.renderer.domElement);
  }
  
  initLights() {
    // Ambient light
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    this.scene.add(ambientLight);
    
    // Point light для glow эффекта
    const pointLight = new THREE.PointLight(0x21A038, 1, 10);
    pointLight.position.set(0, 0, 3);
    this.scene.add(pointLight);
  }
  
  handleResize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    
    this.renderer.setSize(width, height);
    
    if (this.camera) {
      this.camera.aspect = width / height;
      this.camera.updateProjectionMatrix();
    }
  }
  
  setCamera(camera) {
    this.camera = camera;
  }
  
  add(object) {
    this.scene.add(object);
  }
  
  remove(object) {
    this.scene.remove(object);
  }
  
  render() {
    if (this.camera) {
      this.renderer.render(this.scene, this.camera);
    }
  }
  
  getElapsedTime() {
    return this.clock.getElapsedTime();
  }
  
  getDeltaTime() {
    return this.clock.getDelta();
  }
}

