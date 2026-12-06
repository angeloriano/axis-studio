import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/**
 * Generates realistic American dark walnut wood textures (albedo + bump + roughness)
 * and a stitched espresso leather studio desk blotter pad (zero green cutting-mat look).
 */
function createStudioWorkbenchTextures() {
  const width = 2048;
  const height = 1400;

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = width;
  albedoCanvas.height = height;
  const ctx = albedoCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 1024;
  bumpCanvas.height = 700;
  const bctx = bumpCanvas.getContext('2d');

  // 1. Rich Warm Dark Walnut Wood Planks Base (clearly visible framing the desk blotter)
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, '#3a2213');
  bgGrad.addColorStop(0.45, '#2b180d');
  bgGrad.addColorStop(1, '#1b0e07');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, bumpCanvas.width, bumpCanvas.height);

  // Subtle horizontal walnut planks & organic grain fibers
  const plankCount = 8;
  const plankH = height / plankCount;
  for (let p = 0; p < plankCount; p++) {
    const y0 = p * plankH;
    const toneShift = (p % 2 === 0 ? 1 : -1) * 7;
    ctx.fillStyle = `rgba(${56 + toneShift}, ${32 + toneShift}, ${17}, 0.34)`;
    ctx.fillRect(0, y0, width, plankH);

    // Subtle plank seam line
    ctx.fillStyle = 'rgba(10, 5, 2, 0.62)';
    ctx.fillRect(0, y0, width, 2.5);

    // Organic wood grain streaks inside each plank
    for (let g = 0; g < 46; g++) {
      const gy = y0 + (g / 46) * plankH;
      const alpha = 0.08 + ((g * 7 + p * 3) % 9) * 0.016;
      ctx.strokeStyle = g % 3 === 0 ? `rgba(112, 68, 36, ${alpha})` : `rgba(16, 8, 4, ${alpha + 0.06})`;
      ctx.lineWidth = 1.4 + (g % 3);
      ctx.beginPath();
      ctx.moveTo(0, gy);
      for (let x = 0; x <= width; x += 128) {
        const wave = Math.sin(x * 0.004 + p * 2.1 + g * 0.35) * 6;
        ctx.lineTo(x, gy + wave);
      }
      ctx.stroke();

      // Mirror grain subtly into bump canvas
      bctx.strokeStyle = g % 2 === 0 ? 'rgba(150,150,150,0.16)' : 'rgba(98,98,98,0.16)';
      bctx.lineWidth = 1;
      bctx.beginPath();
      bctx.moveTo(0, gy * 0.5);
      bctx.lineTo(bumpCanvas.width, gy * 0.5);
      bctx.stroke();
    }
  }

  // Subtle overhead studio softbox falloff across workbench
  const softboxFalloff = ctx.createRadialGradient(
    width * 0.5,
    height * 0.45,
    140,
    width * 0.5,
    height * 0.45,
    width * 0.65
  );
  softboxFalloff.addColorStop(0, 'rgba(255, 224, 185, 0.06)');
  softboxFalloff.addColorStop(0.6, 'rgba(0, 0, 0, 0.0)');
  softboxFalloff.addColorStop(1, 'rgba(0, 0, 0, 0.48)');
  ctx.fillStyle = softboxFalloff;
  ctx.fillRect(0, 0, width, height);

  // 2. Inset Espresso-Charcoal Full-Grain Leather Studio Desk Pad (smaller so walnut desk clearly frames props)
  const padX = 430;
  const padY = 300;
  const padW = width - padX * 2;
  const padH = height - padY * 2;
  const radius = 32;

  function drawRoundedRect(targetCtx, x, y, w, h, r) {
    targetCtx.beginPath();
    targetCtx.moveTo(x + r, y);
    targetCtx.lineTo(x + w - r, y);
    targetCtx.quadraticCurveTo(x + w, y, x + w, y + r);
    targetCtx.lineTo(x + w, y + h - r);
    targetCtx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    targetCtx.lineTo(x + r, y + h);
    targetCtx.quadraticCurveTo(x, y + h, x, y + h - r);
    targetCtx.lineTo(x, y + r);
    targetCtx.quadraticCurveTo(x, y, x + r, y);
    targetCtx.closePath();
  }

  // Soft leather pad drop shadow onto walnut
  ctx.save();
  drawRoundedRect(ctx, padX + 8, padY + 12, padW, padH, radius);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.58)';
  ctx.fill();
  ctx.restore();

  // Matte espresso/charcoal saddle-leather surface
  ctx.save();
  drawRoundedRect(ctx, padX, padY, padW, padH, radius);
  const padGrad = ctx.createRadialGradient(
    width * 0.5,
    height * 0.46,
    90,
    width * 0.5,
    height * 0.5,
    padW * 0.72
  );
  padGrad.addColorStop(0, '#1c1512');
  padGrad.addColorStop(0.65, '#140e0c');
  padGrad.addColorStop(1, '#0d0907');
  ctx.fillStyle = padGrad;
  ctx.fill();
  ctx.clip();

  // Subtle leather micro-speckle texture
  for (let i = 0; i < 4200; i++) {
    const lx = padX + ((i * 7919) % padW);
    const ly = padY + ((i * 6271) % padH);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 237, 215, 0.022)' : 'rgba(0, 0, 0, 0.08)';
    ctx.fillRect(lx, ly, 2, 2);
  }
  ctx.restore();

  // Thin walnut/gold bevel edge highlight + warm cream saddle-stitching around leather pad
  ctx.save();
  drawRoundedRect(ctx, padX, padY, padW, padH, radius);
  ctx.strokeStyle = 'rgba(214, 168, 79, 0.24)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  drawRoundedRect(ctx, padX + 18, padY + 18, padW - 36, padH - 36, Math.max(12, radius - 14));
  ctx.setLineDash([10, 7]);
  ctx.strokeStyle = 'rgba(255, 224, 184, 0.28)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // Subtle foil-debossed corner studio mark
  ctx.save();
  ctx.fillStyle = 'rgba(214, 168, 79, 0.34)';
  ctx.font = '600 17px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('AXIS STUDIO · MESA DE PRODUÇÃO · ARCOVERDE-PE', padX + 36, padY + padH - 36);
  ctx.restore();

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = 4;

  return { map, bumpMap };
}

/**
 * Generates a subtle high-frequency pebbled bump map for DSLR camera leatherette
 * and the artisan leather caderneta cover.
 */
function createPebbledLeatherBump() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 3600; i++) {
    const x = (i * 73) % size;
    const y = (i * 137 + Math.floor(i / 4)) % size;
    const shade = 100 + ((i * 29) % 55);
    ctx.fillStyle = `rgb(${shade}, ${shade}, ${shade})`;
    ctx.beginPath();
    ctx.arc(x, y, 1.35, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}

/**
 * Creates a crisp 1024x1024 vector replica of the official Axis Studio emblem
 * (navy background, gold-to-white split 'A' with diagonal cut, gold AX / white IS,
 * flanked STUDIO, and COMUNICAÇÃO) for the 3D medallion puck.
 */
function createAxisLogoTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');

  // Deep midnight-navy radial background matching axis-logo.jpg
  const bg = ctx.createRadialGradient(512, 480, 60, 512, 512, 520);
  bg.addColorStop(0, '#071734');
  bg.addColorStop(1, '#040d1e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 1024);

  const goldGrad = ctx.createLinearGradient(320, 150, 680, 520);
  goldGrad.addColorStop(0, '#f0ca75');
  goldGrad.addColorStop(0.5, '#d59d3b');
  goldGrad.addColorStop(1, '#b87d24');

  const slashY = (x) => 560 + (-305 / 600) * (x - 175);

  function drawAMonogramPath() {
    ctx.beginPath();
    ctx.moveTo(512, 138);
    ctx.lineTo(682, 496);
    ctx.lineTo(596, 496);
    ctx.lineTo(512, 304);
    ctx.lineTo(438, 464);
    ctx.lineTo(476, 464);
    ctx.lineTo(462, 496);
    ctx.lineTo(328, 496);
    ctx.closePath();
  }

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(1024, 0);
  ctx.lineTo(1024, slashY(1024) - 8);
  ctx.lineTo(0, slashY(0) - 8);
  ctx.closePath();
  ctx.clip();
  drawAMonogramPath();
  ctx.fillStyle = goldGrad;
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, slashY(0) + 10);
  ctx.lineTo(520, slashY(520) + 10);
  ctx.lineTo(520, 1024);
  ctx.lineTo(0, 1024);
  ctx.closePath();
  ctx.clip();
  drawAMonogramPath();
  ctx.fillStyle = goldGrad;
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(520, slashY(520) + 10);
  ctx.lineTo(1024, slashY(1024) + 10);
  ctx.lineTo(1024, 1024);
  ctx.lineTo(520, 1024);
  ctx.closePath();
  ctx.clip();
  drawAMonogramPath();
  ctx.fillStyle = '#f3f5f8';
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(168, 566);
  ctx.lineTo(780, 250);
  ctx.lineTo(782, 254);
  ctx.lineTo(486, 412);
  ctx.lineTo(172, 569);
  ctx.closePath();
  ctx.fillStyle = '#ecc574';
  ctx.fill();
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '600 138px "Inter Tight", "Helvetica Neue", Arial, sans-serif';
  [
    { ch: 'A', x: 298, color: '#dcb055' },
    { ch: 'X', x: 448, color: '#dcb055' },
    { ch: 'I', x: 562, color: '#f4f6f9' },
    { ch: 'S', x: 696, color: '#f4f6f9' },
  ].forEach((l) => {
    ctx.fillStyle = l.color;
    ctx.fillText(l.ch, l.x, 650);
  });

  ctx.strokeStyle = 'rgba(244, 246, 249, 0.45)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(212, 744);
  ctx.lineTo(318, 744);
  ctx.moveTo(706, 744);
  ctx.lineTo(812, 744);
  ctx.stroke();

  ctx.fillStyle = '#f4f6f9';
  ctx.font = '500 38px "Inter Tight", Arial, sans-serif';
  ['S', 'T', 'U', 'D', 'I', 'O'].forEach((ch, idx) => {
    ctx.fillText(ch, 362 + idx * 60, 746);
  });

  ctx.fillStyle = 'rgba(244, 246, 249, 0.78)';
  ctx.font = '500 21px "Inter Tight", Arial, sans-serif';
  ['C', 'O', 'M', 'U', 'N', 'I', 'C', 'A', 'Ç', 'Ã', 'O'].forEach((ch, idx) => {
    ctx.fillText(ch, 337 + idx * 35, 808);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Interactive 3D Studio Workbench Scene loading the photoreal Blender-sculpted
 * camera, notebook (caderneta), pencil & Axis medallion over a dark walnut studio desk.
 */
export function createHero3DScene() {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.set(0, 2.55, 5.15);
  camera.lookAt(0, 0.05, 0);

  // Authentic 3-Point Photography Studio Softbox + Warm Gold Rim + Cool Slate Fill
  const hemiLight = new THREE.HemisphereLight(0xfff1dc, 0x26150b, 0.72);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff2e0, 3.15);
  keyLight.position.set(3.6, 6.8, 4.4);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 18;
  keyLight.shadow.camera.left = -4.2;
  keyLight.shadow.camera.right = 4.2;
  keyLight.shadow.camera.top = 3.2;
  keyLight.shadow.camera.bottom = -3.2;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.018;
  scene.add(keyLight);

  const goldRim = new THREE.PointLight(0xdca952, 9.5, 18);
  goldRim.position.set(-3.4, 2.3, 2.6);
  scene.add(goldRim);

  const accentFill = new THREE.PointLight(0x9bb3d4, 3.8, 16);
  accentFill.position.set(3.8, 2.0, -2.2);
  scene.add(accentFill);

  // Workbench group (solid walnut studio table + stitched leather desk pad + props)
  const workbenchGroup = new THREE.Group();
  workbenchGroup.position.set(0.12, -0.18, 0);
  scene.add(workbenchGroup);

  const deskTextures = createStudioWorkbenchTextures();
  const walnutTable = new THREE.Mesh(
    new THREE.BoxGeometry(13.2, 0.26, 8.8),
    new THREE.MeshStandardMaterial({
      map: deskTextures.map,
      bumpMap: deskTextures.bumpMap,
      bumpScale: 0.014,
      roughness: 0.62,
      metalness: 0.06,
    })
  );
  // Top face sits cleanly at y = 0.0
  walnutTable.position.y = -0.13;
  walnutTable.receiveShadow = true;
  workbenchGroup.add(walnutTable);

  // Solid brass chamfered desk rule resting subtly along upper-left edge of table
  const leatherBump = createPebbledLeatherBump();
  const deskBrassTrim = new THREE.Mesh(
    new THREE.BoxGeometry(13.22, 0.03, 0.045),
    new THREE.MeshStandardMaterial({
      color: 0xc29340,
      metalness: 0.9,
      roughness: 0.28,
    })
  );
  deskBrassTrim.position.set(0, -0.015, 4.39);
  deskBrassTrim.receiveShadow = true;
  workbenchGroup.add(deskBrassTrim);

  // Blender GLB holder resting flush on y = 0.0
  const rigHolder = new THREE.Group();
  workbenchGroup.add(rigHolder);

  let loadedRig = null;
  let focusRing = null;
  let puckGroup = null;
  let cadernetaGroup = null;

  const loader = new GLTFLoader();
  const baseUrl = (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.BASE_URL) || './';
  const glbUrl = `${baseUrl}models/axis-studio-rig.glb`;

  loader.load(
    glbUrl,
    (gltf) => {
      loadedRig = gltf.scene;
      loadedRig.scale.setScalar(1.08);
      loadedRig.position.set(0.0, 0.0, 0.14);
      // Blender +Y (lens forward) exports to glTF -Z; rotate so lens faces viewer at a natural 3/4 angle
      loadedRig.rotation.y = Math.PI * 0.91;

      loadedRig.traverse((child) => {
        if (child.isMesh) {
          const isMicroTooth =
            child.name.startsWith('Knurl_') ||
            child.name.startsWith('DialFlute') ||
            child.name.startsWith('AperTab_');
          child.castShadow = !isMicroTooth;
          child.receiveShadow = true;

          // Inject crisp micro-pebble grain onto camera leatherette and leather caderneta
          const mat = child.material;
          if (mat && (mat.name === 'CameraLeatherWrap' || mat.name === 'CadernetaLeather')) {
            mat.bumpMap = leatherBump;
            mat.bumpScale = mat.name === 'CameraLeatherWrap' ? 0.012 : 0.008;
            mat.needsUpdate = true;
          }
        }
        if (child.name === 'FocusRing') focusRing = child;
        if (child.name === 'AxisMonogramPuck') puckGroup = child;
        if (child.name === 'StudioCaderneta') cadernetaGroup = child;
      });

      // Mount razor-sharp Axis Studio emblem face onto the 3D medallion ("boton")
      if (puckGroup) {
        const logoHolder = new THREE.Group();
        logoHolder.position.y = 0.062;
        logoHolder.rotation.y = -Math.PI * 0.91 + 0.08;

        const logoFace = new THREE.Mesh(
          new THREE.CircleGeometry(0.515, 64),
          new THREE.MeshPhysicalMaterial({
            map: createAxisLogoTexture(),
            roughness: 0.45,
            metalness: 0.05,
            clearcoat: 0.24,
            clearcoatRoughness: 0.32,
          })
        );
        logoFace.rotation.x = -Math.PI / 2;
        logoFace.receiveShadow = true;
        logoHolder.add(logoFace);
        puckGroup.add(logoHolder);
      }

      rigHolder.add(loadedRig);
    },
    undefined,
    (err) => {
      console.warn('Could not load Blender GLB rig:', err);
    }
  );

  // Subtle warm dust / bokeh motes suspended in keylight
  const particleCount = 46;
  const pPos = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i++) {
    pPos[i * 3] = (Math.random() - 0.5) * 9.0;
    pPos[i * 3 + 1] = 0.25 + Math.random() * 2.6;
    pPos[i * 3 + 2] = (Math.random() - 0.5) * 4.8;
  }
  const particleGeo = new THREE.BufferGeometry();
  particleGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const particles = new THREE.Points(
    particleGeo,
    new THREE.PointsMaterial({
      color: 0xffedd7,
      size: 0.028,
      transparent: true,
      opacity: 0.36,
    })
  );
  scene.add(particles);

  // Interactive Inspector / Orbit & Preset state
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  let inspectMode = false;
  let isDragging = false;
  let dragStart = { x: 0, y: 0 };
  let orbitOffset = { yaw: 0, pitch: 0, targetYaw: 0, targetPitch: 0 };
  let viewPreset = 'overhead'; // 'overhead' | 'lens' | 'puck' | 'caderneta'
  let viewportAspect = 16 / 9;

  const presets = {
    overhead: { camPos: new THREE.Vector3(0.0, 2.58, 5.10), target: new THREE.Vector3(0.12, 0.24, 0.05) },
    lens: { camPos: new THREE.Vector3(0.45, 1.02, 2.95), target: new THREE.Vector3(0.18, 0.52, 0.42) },
    puck: { camPos: new THREE.Vector3(1.82, 1.38, 2.25), target: new THREE.Vector3(1.58, 0.08, 0.34) },
    caderneta: { camPos: new THREE.Vector3(-1.45, 1.48, 2.35), target: new THREE.Vector3(-1.42, 0.06, -0.18) },
  };
  const currentCamPos = presets.overhead.camPos.clone();
  const currentLookAt = presets.overhead.target.clone();

  function onPointerMove(e) {
    pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;

    if (inspectMode && isDragging) {
      const dx = (e.clientX - dragStart.x) / Math.max(window.innerWidth, 1);
      const dy = (e.clientY - dragStart.y) / Math.max(window.innerHeight, 1);
      dragStart = { x: e.clientX, y: e.clientY };
      orbitOffset.targetYaw += dx * 3.2;
      orbitOffset.targetPitch = Math.max(-0.42, Math.min(0.45, orbitOffset.targetPitch + dy * 1.8));
    }
  }

  function onPointerDown(e) {
    if (!inspectMode) return;
    if (e.target.closest('button, a, .inspect-panel, .topbar, .chapter-dock')) return;
    isDragging = true;
    dragStart = { x: e.clientX, y: e.clientY };
  }

  function onPointerUp() {
    isDragging = false;
  }

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerdown', onPointerDown, { passive: true });
  window.addEventListener('pointerup', onPointerUp, { passive: true });

  function setInspectMode(active) {
    inspectMode = Boolean(active);
    if (!inspectMode) {
      orbitOffset.targetYaw = 0;
      orbitOffset.targetPitch = 0;
      viewPreset = 'overhead';
    }
  }

  function setViewPreset(name) {
    if (presets[name]) {
      viewPreset = name;
      orbitOffset.targetYaw = 0;
      orbitOffset.targetPitch = 0;
    }
  }

  function setLightingPreset(mode) {
    if (mode === 'tungsten') {
      keyLight.color.setHex(0xffd29d);
      keyLight.intensity = 3.25;
      goldRim.color.setHex(0xffa94d);
      goldRim.intensity = 12.5;
      accentFill.color.setHex(0xd97757);
      accentFill.intensity = 5.4;
    } else if (mode === 'cinema' || mode === 'emerald') {
      keyLight.color.setHex(0xe5edff);
      keyLight.intensity = 2.9;
      goldRim.color.setHex(0xdca952);
      goldRim.intensity = 11.0;
      accentFill.color.setHex(0x6c93d1);
      accentFill.intensity = 6.2;
    } else {
      keyLight.color.setHex(0xfff2e0);
      keyLight.intensity = 3.15;
      goldRim.color.setHex(0xdca952);
      goldRim.intensity = 9.5;
      accentFill.color.setHex(0x9bb3d4);
      accentFill.intensity = 3.8;
    }
  }

  function resize(viewportWidth, viewportHeight, scrollOffsetY, canvasHeight) {
    const safeH = Math.max(viewportHeight, 1);
    viewportAspect = viewportWidth / safeH;

    const baseFov = viewportAspect > 1.9 ? 31 : 34;
    camera.fov =
      viewportAspect < 1
        ? Math.min(58, baseFov / Math.max(viewportAspect * 1.15, 0.58))
        : baseFov;
    camera.aspect = viewportAspect;
    camera.setViewOffset(
      viewportWidth,
      safeH,
      0,
      scrollOffsetY,
      viewportWidth,
      canvasHeight
    );
    camera.updateProjectionMatrix();

    if (viewportWidth >= 1440) {
      rigHolder.position.x = 0.2;
      rigHolder.scale.setScalar(1.08);
      workbenchGroup.position.set(0.12, -0.18, 0);
    } else if (viewportWidth > 900) {
      rigHolder.position.x = 0.16;
      rigHolder.scale.setScalar(0.96);
      workbenchGroup.position.set(0.12, -0.18, 0);
    } else if (viewportWidth > 760) {
      rigHolder.position.x = 0.04;
      rigHolder.scale.setScalar(0.84);
      workbenchGroup.position.set(0.08, -0.12, 0);
    } else {
      // Portrait mobile: center props cleanly in upper-middle open 3D stage window
      rigHolder.position.x = 0.02;
      rigHolder.scale.setScalar(0.78);
      workbenchGroup.position.set(0.0, 0.22, 0);
    }
  }

  function update(dt, elapsed, scrollY, viewportHeight, _strength) {
    const lerpFactor = 1 - Math.exp(-dt * 5.2);
    pointer.x += (pointer.tx - pointer.x) * lerpFactor;
    pointer.y += (pointer.ty - pointer.y) * lerpFactor;

    orbitOffset.yaw += (orbitOffset.targetYaw - orbitOffset.yaw) * lerpFactor;
    orbitOffset.pitch += (orbitOffset.targetPitch - orbitOffset.pitch) * lerpFactor;

    const targetPreset = presets[viewPreset] || presets.overhead;
    currentCamPos.lerp(targetPreset.camPos, lerpFactor);
    currentLookAt.lerp(targetPreset.target, lerpFactor);

    const isPortraitMobile = viewportAspect < 0.85;
    const scrollProgress = Math.min(1.4, Math.max(0, scrollY / Math.max(viewportHeight, 1)));
    const mobileDistBoost = isPortraitMobile ? (inspectMode ? 1.18 : 1.24) : 1.0;
    const mobileTargetYShift = isPortraitMobile ? (inspectMode ? -0.32 : -0.16) : 0.0;
    const px = isPortraitMobile ? 0 : pointer.x;
    const py = isPortraitMobile ? 0 : pointer.y;

    camera.position.set(
      currentCamPos.x * (isPortraitMobile ? 0.72 : 1.0) + px * 0.26,
      currentCamPos.y - py * 0.14 + scrollProgress * 0.35 + (isPortraitMobile ? 0.22 : 0),
      currentCamPos.z * mobileDistBoost + scrollProgress * 0.85
    );
    camera.lookAt(
      currentLookAt.x * (isPortraitMobile ? 0.82 : 1.0),
      currentLookAt.y + mobileTargetYShift,
      currentLookAt.z
    );

    // Subtle workbench tilt parallax (props stay physically grounded on tabletop)
    workbenchGroup.rotation.y = orbitOffset.yaw + px * 0.05;
    workbenchGroup.rotation.x = orbitOffset.pitch + py * 0.025;

    if (focusRing) {
      focusRing.rotation.z = Math.sin(elapsed * 0.65) * 0.16 + px * 0.32;
    }
    if (puckGroup) {
      puckGroup.rotation.y = Math.sin(elapsed * 0.45) * 0.05 + px * 0.10;
    }
    if (cadernetaGroup) {
      // Gentle resting position on leather desk pad
      cadernetaGroup.position.y = 0.0;
    }

    particles.rotation.y = elapsed * 0.022 + pointer.x * 0.035;
  }

  function dispose() {
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointerup', onPointerUp);
  }

  return {
    scene,
    camera,
    resize,
    update,
    setInspectMode,
    setViewPreset,
    setLightingPreset,
    dispose,
  };
}
