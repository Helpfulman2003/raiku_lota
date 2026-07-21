import * as THREE from "three";
import { getFXScene } from "./FXScene.js";
import { getDragonScene } from "./DragonScene.js";
import { getTransition } from "./Transition.js";
import { OrbitControls } from "https://cdn.jsdelivr.net/npm/three@0.131/examples/jsm/controls/OrbitControls.js";

const clock = new THREE.Clock();
let transition;
let controls;
init();
animate();

function init() {
  const container = document.getElementById("container");

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(window.devicePixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight);
  container.appendChild(renderer.domElement);

  const w = window.innerWidth;
  const h = window.innerHeight;
  const sharedCamera = new THREE.PerspectiveCamera(50, w / h, 1, 10000);
  sharedCamera.position.z = 2000;

  controls = new OrbitControls(sharedCamera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.05;

  const materialA = new THREE.MeshBasicMaterial({
    color: 0xbfff00,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.8,
  });
  
  const sceneA = getFXScene({
    renderer,
    material: materialA,
    clearColor: 0x000000,
    camera: sharedCamera
  });
  
  const sceneB = getDragonScene({
    renderer,
    clearColor: 0x000000,
    camera: sharedCamera
  });

  transition = getTransition({ renderer, sceneA, sceneB });
  
  window.addEventListener('resize', () => {
    sharedCamera.aspect = window.innerWidth / window.innerHeight;
    sharedCamera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
}

function animate() {
  requestAnimationFrame(animate);
  controls.update();
  transition.render(clock.getDelta());
}
