// PHASE 3: Three.js integration with existing CSS 4-plane stage
// This enhances the AIGAMERIA-Hub with runtime 3D while preserving the CSS stage

// Only initialize if Three.js is available
let threeBridge = null;

try {
  // Check if THREE is globally available (loaded by script tag)
  if (typeof THREE !== 'undefined') {
    threeBridge = {
      init: function(sceneDivId) {
        const container = document.getElementById(sceneDivId);
        if (!container) return null;
        
        // Create Three.js scene
        const scene = new THREE.Scene();
        scene.background = new THREE.Color(0x07040f);
        
        // Camera - positioned for the spatial stage
        const camera = new THREE.PerspectiveCamera(60, container.clientWidth / container.clientHeight, 0.1, 100);
        camera.position.set(0, 0, 3);
        
        // Renderer
        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setSize(container.clientWidth, container.clientHeight);
        renderer.setPixelRatio(window.devicePixelRatio);
        renderer.shadowMap.enabled = true;
        container.appendChild(renderer.domElement);
        
        // Cinematic lighting
        // Main key light
        const keyLight = new THREE.DirectionalLight(0xffffff, 0.8);
        keyLight.position.set(5, 10, 7.5);
        keyLight.castShadow = true;
        scene.add(keyLight);
        
        // Fill light
        const fillLight = new THREE.DirectionalLight(0xffffff, 0.3);
        fillLight.position.set(-5, -5, -5);
        scene.add(fillLight);
        
        // Ambient light
        const ambientLight = new THREE.AmbientLight(0x2a1f3d, 0.5);
        scene.add(ambientLight);
        
        // Environment map for realism
        const envCube = new THREE.CubeTextureLoader().setPath('public/env/').load([
          'tactical-far.jpg', 'tactical-far.jpg', 'tactical-far.jpg',
          'tactical-far.jpg', 'tactical-far.jpg', 'tactical-far.jpg'
        ]);
        envCube.format = THREE.RGBFormat;
        scene.environment = envCube;
        
        // Simple placeholder object that respects the spatial stage
        const geometry = new THREE.BoxGeometry(1, 1, 1);
        const material = new THREE.MeshStandardMaterial({ 
          color: 0xff9f43,
          metalness: 0.3,
          roughness: 0.6
        });
        const object = new THREE.Mesh(geometry, material);
        object.castShadow = true;
        object.receiveShadow = true;
        scene.add(object);
        
        // Animation
        let animate = function() {
          requestAnimationFrame(animate);
          object.rotation.y += 0.01;
          object.rotation.x += 0.005;
          renderer.render(scene, camera);
        };
        animate();
        
        // Handle resize
        window.addEventListener('resize', function() {
          camera.aspect = container.clientWidth / container.clientHeight;
          camera.updateProjectionMatrix();
          renderer.setSize(container.clientWidth, container.clientHeight);
        });
        
        return { scene, camera, renderer };
      },
      // Create a human avatar with natural animation
      createAvatar: function(position, isMale) {
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
        camera.position.set(0, 0, 3);
        
        const renderer = new THREE.WebGLRenderer({ antialias: true });
        renderer.setSize(1, 1);
        renderer.setPixelRatio(window.devicePixelRatio);
        
        // Load appropriate avatar model based on gender
        const materialColor = isMale ? 0xff9f43 : 0xff6b9d;
        
        const geometry = new THREE.SphereGeometry(0.3, 16, 16);
        const material = new THREE.MeshStandardMaterial({ color: materialColor });
        const head = new THREE.Mesh(geometry, material);
        head.position.copy(position || new THREE.Vector3(0, 1.5, 0));
        
        // Simple "animation" - subtle head tilt
        let time = 0;
        const animate = function() {
          requestAnimationFrame(animate);
          time += 0.016;
          // Natural breathing/slight movement
          head.position.y = 1.5 + Math.sin(time * 2) * 0.02;
          head.rotation.z = Math.sin(time * 1.5) * 0.05;
          renderer.render(scene, camera);
        };
        animate();
        
        return { head, renderer };
      }
    };
  }
} catch (e) {
  console.warn('Three.js bridge init error:', e.message);
}

// Export
window.AIGAMERIA = window.AIGAMERIA || {};
window.AIGAMERIA.threePhase3 = threeBridge;

// Auto-init if scene div exists and THREE is loaded
if (typeof THREE !== 'undefined') {
  const sceneDiv = document.getElementById('scene');
  if (sceneDiv && threeBridge && threeBridge.init) {
    threeBridge.init('scene');
  }
}
