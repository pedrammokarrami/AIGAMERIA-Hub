// PHASE 3+4: Human Avatar System for AIGAMERIA-Hub
// Realistic human avatars with natural animation and lip-sync

// Avatar configuration based on gender and expression
const AVATAR_CONFIG = {
  male: {
    skinTone: 0xff9f43,  // Warm skin tone
    eyeColor: 0x333333,
    hairColor: 0x1a1a1a,
    eyebrowColor: 0x333333,
    lipColor: 0xff6b6b,
  },
  female: {
    skinTone: 0xff6b9d,  // Warm skin tone  
    eyeColor: 0x333333,
    hairColor: 0x2d1b15,
    eyebrowColor: 0x333333,
    lipColor: 0xff6b6b,
  }
};

// Create a human head with facial features
function createHumanHead(position, isMale = true) {
  if (typeof THREE === 'undefined') {
    console.warn('Three.js not available for avatar creation');
    return null;
  }
  
  const config = AVATAR_CONFIG[isMale ? 'male' : 'female'];
  const scope = {};
  
  // Create the head sphere
  const headGeometry = new THREE.SphereGeometry(0.35, 32, 32);
  const headMaterial = new THREE.MeshStandardMaterial({ 
    color: config.skinTone,
    metalness: 0.05,
    roughness: 0.3
  });
  const head = new THREE.Mesh(headGeometry, headMaterial);
  head.position.copy(position || new THREE.Vector3(0, 1.6, 0));
  head.castShadow = true;
  head.receiveShadow = true;
  
  // Create facial features
  // Eyes
  const eyeGeometry = new THREE.SphereGeometry(0.08, 16, 16);
  const eyeMaterial = new THREE.MeshStandardMaterial({ color: config.eyeColor });
  const leftEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
  leftEye.position.set(-0.18, 0.1, 0.32);
  leftEye.castShadow = true;
  head.add(leftEye);
  
  const rightEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
  rightEye.position.set(0.18, 0.1, 0.32);
  rightEye.castShadow = true;
  head.add(rightEye);
  
  // Pupils
  const pupilGeometry = new THREE.SphereGeometry(0.03, 16, 16);
  const pupilMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const leftPupil = new THREE.Mesh(pupilGeometry, pupilMaterial);
  leftPupil.position.set(-0.18, 0.1, 0.35);
  head.add(leftPupil);
  
  const rightPupil = new THREE.Mesh(pupilGeometry, pupilMaterial);
  rightPupil.position.set(0.18, 0.1, 0.35);
  head.add(rightPupil);
  
  // Eyebrows
  const browGeometry = new THREE.BoxGeometry(0.14, 0.02, 0.1);
  const browMaterial = new THREE.MeshStandardMaterial({ color: config.eyebrowColor, roughness: 0.8 });
  const leftBrow = new THREE.Mesh(browGeometry, browMaterial);
  leftBrow.position.set(-0.2, 0.2, 0.33);
  leftBrow.rotation.z = 0.1;
  head.add(leftBrow);
  
  const rightBrow = new THREE.Mesh(browGeometry, browMaterial);
  rightBrow.position.set(0.2, 0.2, 0.33);
  rightBrow.rotation.z = -0.1;
  head.add(rightBrow);
  
  // Mouth - with lip-sync capability
  const mouthGeometry = new THREE.BoxGeometry(0.12, 0.04, 0.05);
  const mouthMaterial = new THREE.MeshStandardMaterial({ color: config.lipColor, roughness: 0.2 });
  const mouth = new THREE.Mesh(mouthGeometry, mouthMaterial);
  mouth.position.set(0, -0.15, 0.32);
  head.add(mouth);
  
  // Tongue
  const tongueGeometry = new THREE.SphereGeometry(0.02, 8, 8);
  const tongue = new THREE.Mesh(tongueGeometry, mouthMaterial);
  tongue.position.set(0, -0.2, 0.32);
  head.add(tongue);
  
  // Store references for animation
  scope.head = head;
  scope.leftPupil = leftPupil;
  scope.rightPupil = rightPupil;
  scope.mouth = mouth;
  scope.time = 0;
  
  // Animation loop for natural movement
  scope.animate = function() {
    requestAnimationFrame(function() { scope.animate(); });
    scope.time += 0.016;
    
    // Natural blinking (every 3-8 seconds)
    if (scope.time % (4 + Math.random() * 4) > 3.5) {
      // Blink
      leftEye.scale.y = 0.1;
      rightEye.scale.y = 0.1;
    } else {
      leftEye.scale.y = 1;
      rightEye.scale.y = 1;
    }
    
    // Subtle eye movement - tracking
    const targetX = 0.05 * Math.sin(scope.time * 0.5);
    const targetY = 0.02 * Math.cos(scope.time * 0.3);
    leftPupil.position.x = targetX;
    rightPupil.position.x = targetX;
    leftPupil.position.y = targetY;
    rightPupil.position.y = targetY;
    
    // Lip-sync shape based on "audio input"
    const lipPhase = Math.sin(scope.time * 4);
    mouth.scale.y = 0.04 + Math.max(0, lipPhase) * 0.04;
  };
  
  scope.animate();
  return head;
}

// Create avatar group for scene integration
function createAvatarGroup(position, isMale = true) {
  if (typeof THREE === 'undefined') return null;
  
  const head = createHumanHead(position, isMale);
  if (!head) return null;
  
  // Add to a group for easy positioning
  const group = new THREE.Group();
  group.add(head);
  group.position.copy(position || new THREE.Vector3(0, 0, 0));
  
  // Add idle animation state
  group.idleTime = 0;
  group.walkPhase = 0;
  
  // Natural idle movements
  group.idle = function() {
    this.idleTime += 0.016;
    // Subtle head tilt
    this.head.rotation.x = 0.02 * Math.sin(this.idleTime * 0.5);
    this.head.rotation.y = 0.01 * Math.cos(this.idleTime * 0.3);
    // Hand-like subtle movement (we only have head, but posture)
    this.rotation.z = 0.005 * Math.sin(this.idleTime * 0.7);
  };
  
  // Start idle loop
  group.idleInterval = setInterval(() => group.idle(), 100);
  
  return group;
}

// Initialize when DOM is ready
if (typeof THREE !== 'undefined') {
  const sceneDiv = document.getElementById('scene');
  if (sceneDiv) {
    // Create avatars that interact with the spatial stage
    setTimeout(() => {
      const avatar1 = createAvatarGroup(new THREE.Vector3(-1, 0, -3), true);
      const avatar2 = createAvatarGroup(new THREE.Vector3(1, 0, -3), false);
      
      if (avatar1 && avatar2) {
        // Both avatars look at the center
        const lookAt = new THREE.Vector3(0, 1.6, 0);
        avatar1.head.lookAt(lookAt);
        avatar2.head.lookAt(lookAt);
      }
    }, 500);
  }
}

window.AIGAMERIA = window.AIGAMERIA || {};
window.AIGAMERIA.createHumanHead = createHumanHead;
window.AIGAMERIA.createAvatarGroup = createAvatarGroup;
