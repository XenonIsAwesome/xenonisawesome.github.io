/* Renders the ThinkPad model (assets/models/thinkpad, CC BY 4.0, see assets/models/ATTRIBUTION.md)
   with three.js. The page has a transparent canvas over a white panel; a ShadowMaterial floor
   catches the soft shadow. The display mesh has no UVs in the source file, so they are generated.

   const laptop = await createLaptop(container);
   laptop.setYaw(deg)            0 = screen facing the viewer, + turns it to the right
   laptop.screen                 the <canvas> shown on the display (draw into it, then call laptop.screenChanged())
   laptop.render()               draw a frame */
import * as THREE from 'three';
import { GLTFLoader } from './vendor/loaders/GLTFLoader.js';
import { RoomEnvironment } from './vendor/environments/RoomEnvironment.js';

export const SCREEN_W = 1280, SCREEN_H = 750;     // texture size (display is ~1.7:1)

export async function createLaptop(container) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.85;

  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(-0.7, 7, 1.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 1, far: 14 });
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.01; sun.shadow.radius = 9; sun.shadow.blurSamples = 20;
  scene.add(sun);
  const rim = new THREE.DirectionalLight(0xcfe0ff, 0.7);
  rim.position.set(3, 2.4, -3);
  scene.add(rim);

  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 60);

  // ---- model ----
  const gltf = await new GLTFLoader().loadAsync('assets/models/thinkpad/scene.gltf');
  const model = gltf.scene;
  model.updateMatrixWorld(true);

  const mat = {
    body:   new THREE.MeshStandardMaterial({ color: 0x161618, roughness: 0.4, metalness: 0.12 }),
    feet:   new THREE.MeshStandardMaterial({ color: 0x0b0b0c, roughness: 0.85 }),
    legend: new THREE.MeshStandardMaterial({ color: 0x8a8a92, roughness: 0.6 }),
    logo:   new THREE.MeshStandardMaterial({ color: 0x77777d, roughness: 0.3, metalness: 0.8 }),
    red:    new THREE.MeshStandardMaterial({ color: 0xa81d24, roughness: 0.45 }),
    stick:  new THREE.MeshStandardMaterial({ color: 0x0a0a0b, roughness: 0.7 }),
    led:    new THREE.MeshStandardMaterial({ color: 0x2c2c30, roughness: 0.5 })
  };
  const byName = {
    'Material.006': mat.body, 'Material.014': mat.feet, 'material_0': mat.legend, 'Material.011': mat.logo,
    'Material.008': mat.red, 'Material.007': mat.red, 'Material.009': mat.red, 'Material.002': mat.stick,
    'Material.012': mat.led, 'Material.013': mat.led
  };

  // display: black glass that emits the screen texture
  const screenCanvas = document.createElement('canvas');
  screenCanvas.width = SCREEN_W; screenCanvas.height = SCREEN_H;
  const tex = new THREE.CanvasTexture(screenCanvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const glass = new THREE.MeshStandardMaterial({
    color: 0x000000, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 1,
    roughness: 0.12, metalness: 0, envMapIntensity: 0.7
  });
  glass.toneMapped = false;

  model.traverse(o => {
    if (!o.isMesh) return;
    o.castShadow = o.receiveShadow = true;
    if (o.material.name === 'Material.010') {
      // generate UVs from the panel's world-space extent (u along x, v along y)
      const g = o.geometry, p = g.attributes.position, v = new THREE.Vector3();
      const box = new THREE.Box3().setFromObject(o), size = box.getSize(new THREE.Vector3());
      const uv = new Float32Array(p.count * 2);
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
        uv[i * 2] = (v.x - box.min.x) / size.x;
        uv[i * 2 + 1] = (v.y - box.min.y) / size.y;
      }
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      o.material = glass; o.castShadow = false;
    } else {
      o.material = byName[o.material.name] || mat.body;
    }
  });

  // centre the model on the pivot so spinning stays on the spot
  const box = new THREE.Box3().setFromObject(model);
  const c = box.getCenter(new THREE.Vector3());
  model.position.set(-c.x, -box.min.y, -c.z);
  const pivot = new THREE.Group();
  pivot.add(model);
  scene.add(pivot);
  const height = box.max.y - box.min.y;

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.ShadowMaterial({ opacity: 0.17 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  scene.add(floor);

  // ---- sizing: fit the laptop in its panel ----
  const pitch = 18 * Math.PI / 180, target = new THREE.Vector3(0, height * 0.42, 0);
  function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const d = Math.max((3.4 * 1.12 / 2) / (t * camera.aspect), (height * 1.75 / 2) / t);
    camera.position.set(0, target.y + d * Math.sin(pitch), d * Math.cos(pitch));
    camera.lookAt(target);
    renderer.render(scene, camera);          // resizing clears the canvas
  }
  new ResizeObserver(resize).observe(container);
  resize();

  return {
    screen: screenCanvas,
    screenChanged() { tex.needsUpdate = true; },
    setYaw(deg) { pivot.rotation.y = THREE.MathUtils.degToRad(deg); },
    render() { renderer.render(scene, camera); }
  };
}
