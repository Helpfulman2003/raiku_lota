import * as THREE from "three";

const objCount = 5000;
function getMeshProps() {
  const arr = [];
  for (let i = 0; i < objCount; i += 1) {
    arr.push(
      {
        position: {
          x: Math.random() * 10000 - 5000,
          y: Math.random() * 6000 - 3000,
          z: Math.random() * 8000 - 4000
        },
        rotation: {
          x: Math.random() * 2 * Math.PI,
          y: Math.random() * 2 * Math.PI,
          z: Math.random() * 2 * Math.PI,
        },
        scale: Math.random() * 100 + 50
      }
    )
  }
  return arr;
}

const dummyProps = getMeshProps();
function getMesh(material, needsAnimatedColor = false) {
  // Notched hexagon shape (like raiku_zeta)
  const hexRadius = 0.5; // Keep small - scale in getMeshProps handles the final size
  const hexShape = new THREE.Shape();
  const hexPts = [];
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3;
    hexPts.push(new THREE.Vector2(Math.cos(angle) * hexRadius, Math.sin(angle) * hexRadius));
  }
  hexShape.moveTo(hexPts[2].x, hexPts[2].y); // Top-Left
  hexShape.lineTo(hexPts[1].x, hexPts[1].y); // Top-Right
  hexShape.lineTo(hexPts[0].x, hexPts[0].y); // Right
  hexShape.lineTo(hexPts[5].x, hexPts[5].y); // Bottom-Right
  hexShape.lineTo(hexPts[4].x, hexPts[4].y); // Bottom-Left
  hexShape.lineTo(0, 0);                      // Center (notch)
  hexShape.lineTo(hexPts[3].x, hexPts[3].y); // Left
  hexShape.lineTo(hexPts[2].x, hexPts[2].y); // Back to Top-Left

  const geometry = new THREE.ShapeGeometry(hexShape);
  const mesh = new THREE.InstancedMesh(geometry, material, objCount);

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  let props;
  for (let i = 0; i < objCount; i++) {
    props = dummyProps[i];
    dummy.position.x = props.position.x;
    dummy.position.y = props.position.y;
    dummy.position.z = props.position.z;

    dummy.rotation.x = props.rotation.x;
    dummy.rotation.y = props.rotation.y;
    dummy.rotation.z = props.rotation.z;

    dummy.scale.set(props.scale, props.scale, props.scale);

    dummy.updateMatrix();

    mesh.setMatrixAt(i, dummy.matrix);
    if (needsAnimatedColor) { mesh.setColorAt(i, color.setScalar(0.1 + 0.9 * Math.random())); }
  }
  return mesh;
}

export function getFXScene({ renderer, material, clearColor, needsAnimatedColor = false, camera }) {

  const w = window.innerWidth;
  const h = window.innerHeight;
  if (!camera) {
    camera = new THREE.PerspectiveCamera( 50, w / h, 1, 10000);
    camera.position.z = 2000;
  }

  // Setup scene
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(clearColor, 0.0002);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x555555, 1.0));
  const mesh = getMesh(material, needsAnimatedColor);
  scene.add(mesh);

  const fbo = new THREE.WebGLRenderTarget(w, h);

  const rotationSpeed = new THREE.Vector3(0.1, -0.2, 0.15);
  const update = (delta) => {
    mesh.rotation.x += delta * rotationSpeed.x;
    mesh.rotation.y += delta * rotationSpeed.y;
    mesh.rotation.z += delta * rotationSpeed.z;
    if (needsAnimatedColor) {
      material.color.setHSL(0.1 + 0.5 * Math.sin(0.0002 * Date.now()), 1, 0.5);
    }
  }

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
};