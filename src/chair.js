import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function createChair() {
  const chair = new T.Group();
  const parts = [];
  const grain = document.createElement('canvas');
  grain.width = grain.height = 512;
  const ctx = grain.getContext('2d');
  ctx.fillStyle = '#a97040';
  ctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 2) {
    const wave = Math.sin(y * .043) * 12 + Math.cos(y * .16) * 9;
    ctx.strokeStyle = 'rgba(' + (wave > 0 ? '252,195,120,' : '61,36,17,') + (Math.abs(wave) / 160 + .035) + ')';
    ctx.beginPath();
    for (let x = 0; x <= 512; x += 8) {
      const h = y + Math.sin(x * .012 + y * .016) * 10 + Math.cos(x * .03 + y * .065) * 2;
      if (x) ctx.lineTo(x, h);
      else ctx.moveTo(x, h);
    }
    ctx.stroke();
  }
  const woodMap = new T.CanvasTexture(grain);
  woodMap.colorSpace = T.SRGBColorSpace;
  woodMap.anisotropy = 8;
  const cloth = document.createElement('canvas');
  cloth.width = cloth.height = 512;
  const clothCtx = cloth.getContext('2d');
  clothCtx.fillStyle = '#dbd0b7';
  clothCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 17000; i++) {
    const x = ((i * 374761393) >>> 0) % 512;
    const y = ((i * 668265263 + (i % 173) * 3769) >>> 0) % 512;
    clothCtx.fillStyle = i % 3 ? 'rgba(255,250,234,.24)' : 'rgba(100,82,64,.18)';
    clothCtx.beginPath();
    clothCtx.ellipse(x, y, 1 + (i % 7) / 3, 1, i % 5, 0, Math.PI * 2);
    clothCtx.fill();
  }
  const clothMap = new T.CanvasTexture(cloth);
  clothMap.colorSpace = T.SRGBColorSpace;
  clothMap.anisotropy = 8;
  const wood = new T.MeshStandardMaterial({ map: woodMap, roughness: .48, color: '#f3dfba' });
  const upholstery = new T.MeshStandardMaterial({ map: clothMap, bumpMap: clothMap, bumpScale: .025, roughness: .94 });
  const piping = new T.MeshStandardMaterial({ color: '#ddd0b8', roughness: .98 });
  const metal = new T.MeshStandardMaterial({ color: '#594937', metalness: .54, roughness: .52 });

  function group(x, y, z) {
    const item = new T.Group();
    chair.add(item);
    parts.push({ item, offset: new T.Vector3(x, y, z) });
    return item;
  }
  function box(parent, width, height, depth, radius, position, material, angles = []) {
    const mesh = new T.Mesh(new RoundedBoxGeometry(width, height, depth, 4, radius), material);
    mesh.position.set(...position);
    mesh.rotation.set(angles[0] || 0, angles[1] || 0, angles[2] || 0);
    parent.add(mesh);
    return mesh;
  }
  function rail(parent, start, end, width, radius = .021, material = wood) {
    const a = new T.Vector3(...start);
    const b = new T.Vector3(...end);
    const center = a.clone().lerp(b, .5);
    const mesh = box(parent, width, a.distanceTo(b), width, radius, center.toArray(), material);
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.sub(a).normalize());
  }
  const platform = group(0, -.13, 0);
  box(platform, 1.5, .125, 1.38, .045, [0, .78, .07], wood, [-.04]);
  for (const side of [-1, 1]) {
    const x = side * .82;
    const frame = group(side * .68, 0, 0);
    rail(frame, [x + side * .08, .055, .62], [x, 1.36, .57], .16);
    rail(frame, [x + side * .075, .055, -.72], [x, 1.36, -.61], .16);
    rail(frame, [x, .74, -.65], [x, .81, .62], .15);
    box(frame, .22, .135, 1.56, .04, [x, 1.35, .01], wood, [.025]);
    for (const z of [-.64, .58]) {
      const pin = new T.Mesh(new T.CylinderGeometry(.034, .034, .018, 20), metal);
      pin.position.set(x + side * .083, .76, z);
      pin.rotation.z = Math.PI / 2;
      frame.add(pin);
    }
  }
  const backFrame = group(0, .08, -.56);
  for (const x of [-.70, .70]) rail(backFrame, [x, .76, -.53], [x, 2.02, -.86], .125);
  rail(backFrame, [-.72, 1.81, -.8], [.72, 1.81, -.8], .13);
  rail(backFrame, [-.73, 1.11, -.61], [.73, 1.11, -.61], .105);
  const seat = group(0, .55, .31);
  box(seat, 1.44, .30, 1.36, .145, [0, .972, .13], upholstery, [-.055]);
  box(seat, 1.426, .043, 1.338, .018, [0, .928, .138], piping, [-.055]);
  const back = group(0, .82, -.18);
  box(back, 1.44, 1.02, .31, .15, [0, 1.658, -.648], upholstery, [-.245]);
  box(back, 1.406, .985, .06, .028, [0, 1.675, -.754], piping, [-.245]);
  return { chair, parts, textures: [woodMap, clothMap] };
}

export function makeScene(canvas, opaque = false) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: !opaque, antialias: true, preserveDrawingBuffer: opaque });
  renderer.setClearColor('#e9e0f7', opaque ? 1 : 0);
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-3, 3, 2, -2, .1, 60);
  camera.position.set(4.2, 3.05, 6.8);
  camera.lookAt(0, 1.05, 0);
  scene.add(new T.HemisphereLight('#fff8e8', '#647c60', 2.3));
  const key = new T.DirectionalLight('#fff0d1', 3.05);
  key.position.set(-4, 5, 4);
  scene.add(key);
  const rim = new T.DirectionalLight('#ffffff', 1.65);
  rim.position.set(3, 2, -4);
  scene.add(rim);
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = shadowCanvas.height = 128;
  const ctx = shadowCanvas.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
  g.addColorStop(0, 'rgba(31,45,28,.42)');
  g.addColorStop(.5, 'rgba(43,59,39,.19)');
  g.addColorStop(1, 'rgba(43,59,39,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const shadowMap = new T.CanvasTexture(shadowCanvas);
  const shadow = new T.Mesh(new T.PlaneGeometry(4.65, 3.18), new T.MeshBasicMaterial({ map: shadowMap, transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = .012;
  scene.add(shadow);
  const model = createChair();
  scene.add(model.chair);
  return { renderer, camera, scene, ...model, textures: [...model.textures, shadowMap] };
}
