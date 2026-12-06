// Three.js bridge for AIGAMERIA-Hub
// Integrates with the existing CSS 4-plane spatial stage

// Initialize Three.js scene alongside CSS stage
function initThreeBridge() {
  const sceneDiv = document.getElementById('scene');
  if (!sceneDiv) return;
  
  // Create Three.js scene
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x07040f);
  
  // Camera
  const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
  camera.position.z = 5;
  
  // Renderer
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  document.body.appendChild(renderer.domElement);
  
  // Simple cube as placeholder
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const material = new THREE.MeshStandardMaterial({ color: 0xffffff });
  const cube = new THREE.Mesh(geometry, material);
  scene.add(cube);
  
  // Light
  const light = new THREE.DirectionalLight(0xffffff, 1);
  light.position.set(5, 10, 5);
  scene.add(light);
  const ambientLight = new THREE.AmbientLight(0x404040);
  scene.add(ambientLight);
  
  // Animation loop
  let animate = function() {
    requestAnimationFrame(animate);
    cube.rotation.x += 0.01;
    cube.rotation.y += 0.01;
    renderer.render(scene, camera);
  };
  animate();
  
  // Handle resize
  window.addEventListener('resize', function() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initThreeBridge);
} else {
  initThreeBridge();
}

// Export for potential external use
window.AIGAMERIA = window.AIGAMERIA || {};
window.AIGAMERIA.threeBridge = { initThreeBridge };
