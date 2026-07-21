import * as THREE from "three";
import { GLTFLoader } from "https://cdn.jsdelivr.net/npm/three@0.131/examples/jsm/loaders/GLTFLoader.js";

export function getDragonScene({ renderer, clearColor, camera }) {

  const w = window.innerWidth;
  const h = window.innerHeight;
  if (!camera) {
    camera = new THREE.PerspectiveCamera(50, w / h, 1, 10000);
    camera.position.z = 2000;
  }

  // Setup scene
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(clearColor, 0.0002);

  // Neon green ambient light
  scene.add(new THREE.AmbientLight(0x113311, 1.0));
  scene.add(new THREE.HemisphereLight(0xffffff, 0x555555, 0.5));
  
  // Yellow-green point light in the center
  const pointLight = new THREE.PointLight(0xbfff00, 2, 5000);
  pointLight.position.set(0, 0, 0);
  scene.add(pointLight);

  const fbo = new THREE.WebGLRenderTarget(w, h);

  // --- Add model.png with correct aspect ratio ---
  const planeGeom = new THREE.PlaneGeometry(1, 1);
  const planeMat = new THREE.MeshStandardMaterial({ 
    color: 0xbfff00, // Tint the image with the neon yellow-green color
    transparent: true, 
    side: THREE.DoubleSide,
    emissive: 0x446600, // Matching emissive glow
    roughness: 0.2
  });
  const centerImage = new THREE.Mesh(planeGeom, planeMat);
  centerImage.scale.set(800, 800, 1); // temporary scale
  scene.add(centerImage);

  const textureLoader = new THREE.TextureLoader();
  textureLoader.load('./model.png', (texture) => {
    planeMat.map = texture;
    planeMat.needsUpdate = true;
    
    // Fix the distortion by getting the correct aspect ratio
    const imgWidth = texture.image.width;
    const imgHeight = texture.image.height;
    const aspect = imgWidth / imgHeight;
    
    // Scale it to be large but keep the correct proportions
    const baseSize = 800;
    if (aspect > 1) {
      centerImage.scale.set(baseSize * aspect, baseSize, 1);
    } else {
      centerImage.scale.set(baseSize, baseSize / aspect, 1);
    }
  });

  // --- Add Neon Particles Background ---
  const particlesGeo = new THREE.BufferGeometry();
  const particlesCount = 2000;
  const posArray = new Float32Array(particlesCount * 3);
  for (let i = 0; i < particlesCount * 3; i++) {
    posArray[i] = (Math.random() - 0.5) * 6000; // Spread out over a large area
  }
  particlesGeo.setAttribute(
    'position',
    new THREE.BufferAttribute(posArray, 3)
  );
  const particlesMat = new THREE.PointsMaterial({
    size: 20,
    color: 0xbfff00, // new color
    transparent: true,
    opacity: 0.4, // 0x66 in hex is about 40% opacity (102/255 = 0.4)
    blending: THREE.AdditiveBlending,
  });
  const particlesMesh = new THREE.Points(particlesGeo, particlesMat);
  scene.add(particlesMesh);

  let dragon;
  let mixer;
  let angle = 0;
  
  const loader = new GLTFLoader();
  loader.load('./demon_dragon.glb', (gltf) => {
    dragon = gltf.scene;
    // Make the dragon a bit bigger
    dragon.scale.set(800, 800, 800);
    
    // Setup animation for flapping wings
    if (gltf.animations && gltf.animations.length > 0) {
      mixer = new THREE.AnimationMixer(dragon);
      const action = mixer.clipAction(gltf.animations[0]);
      action.play();
    }
    
    // Apply emissive material
    dragon.traverse((child) => {
      if (child.isMesh) {
        child.material = new THREE.MeshStandardMaterial({
          color: 0xbfff00,
          emissive: 0x446600,
          roughness: 0.4,
          metalness: 0.8,
        });
      }
    });

    scene.add(dragon);
  }, undefined, (error) => {
    console.error('An error happened loading demon_dragon.glb:', error);
  });

  const update = (delta) => {
    if (dragon) {
      // Fly around the center image
      angle += delta * 0.5;
      const radius = 1400; // wider radius for bigger dragon
      dragon.position.x = Math.sin(angle) * radius;
      dragon.position.z = Math.cos(angle) * radius;
      dragon.position.y = Math.sin(Date.now() * 0.002) * 300;
      
      // Make the dragon face its flying direction
      dragon.rotation.y = angle + Math.PI / 2;
    }
    
    if (mixer) {
      mixer.update(delta);
    }
    
    if (centerImage) {
      // Gently wobble the center image
      centerImage.rotation.y = Math.sin(Date.now() * 0.001) * 0.2;
    }
    
    // Slowly rotate the particle field
    if (particlesMesh) {
      particlesMesh.rotation.y -= delta * 0.05;
      particlesMesh.rotation.x += delta * 0.02;
    }
  };

  const render = (delta, rtt) => {
    update(delta);

    renderer.setClearColor(clearColor);

    if (rtt) {
      renderer.setRenderTarget(fbo);
      renderer.clear();
      renderer.render(scene, camera);
    } else {
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
    }
  };

  return { fbo, render, update };
}
