import * as THREE from 'three';
import vertexShader from '../shaders/img.vert?raw';
import fragmentShader from '../shaders/img.frag?raw';
import { createHero3DScene } from './heroScene.js';

/**
 * Unified WebGL Scroll Sync Engine adapted from lusionltd/WebGL-Scroll-Sync.
 * Combines the 3D Hero Camera Lens with zero-drift DOM-synced photo planes
 * on a single position:absolute WebGL canvas (no scroll-jacking).
 */
export function createScrollSyncEngine() {
  const domWrapper = document.getElementById('wrapper');
  const canvas = document.getElementById('canvas');
  if (!domWrapper || !canvas) return null;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
  } catch (err) {
    console.warn('WebGL unavailable, falling back to native DOM images.', err);
    return null;
  }

  document.documentElement.classList.add('has-webgl');
  renderer.autoClear = false;
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  let isContextLost = false;
  const onContextLost = (e) => {
    e.preventDefault();
    isContextLost = true;
    document.documentElement.classList.remove('has-webgl');
  };
  const onContextRestored = () => {
    isContextLost = false;
    document.documentElement.classList.add('has-webgl');
    onResize();
  };
  canvas.addEventListener('webglcontextlost', onContextLost, false);
  canvas.addEventListener('webglcontextrestored', onContextRestored, false);

  const sceneSync = new THREE.Scene();
  const orthoCam = new THREE.Camera();
  const geometry = new THREE.PlaneGeometry(1, 1, 16, 16);
  const hero3D = createHero3DScene();

  const getDpr = () => Math.min(window.devicePixelRatio || 1, 1.5);
  let viewportWidth = domWrapper.clientWidth;
  let viewportHeight = window.innerHeight;
  let canvasHeight = viewportHeight;
  let padding = 0.25;
  let isNoFix = false;
  let isFixedWithPadding = true;
  let shaderMode = 0; // 0: Cinema Gold, 1: Velocity Streak, 2: Editorial B&W

  let time = performance.now() / 1000;
  let prevScrollY = window.scrollY;
  let strength = 0;
  let scrollDir = 1;
  let rafId = null;

  const resolution = new THREE.Vector2(1, 1);
  const scrollOffset = new THREE.Vector2(0, 0);
  const sharedUniforms = {
    u_resolution: { value: resolution },
    u_scrollOffset: { value: scrollOffset },
    u_time: { value: 0 },
    u_strength: { value: 0 },
    u_scrollDir: { value: 1 },
    u_mode: { value: 0 },
  };

  const itemList = [];
  const textureLoader = new THREE.TextureLoader();

  function setupImageMeshes() {
    const containers = document.querySelectorAll('.webgl-image');
    containers.forEach((domContainer, index) => {
      const imgEl = domContainer.querySelector('img');
      if (!imgEl) return;

      const src = imgEl.getAttribute('src');
      const uTexSize = new THREE.Vector2(640, 640);
      const texture = textureLoader.load(src, (loadedTex) => {
        if (loadedTex.image) {
          uTexSize.set(
            loadedTex.image.naturalWidth || loadedTex.image.width || 640,
            loadedTex.image.naturalHeight || loadedTex.image.height || 640
          );
        }
      });
      texture.minFilter = THREE.LinearFilter;
      texture.magFilter = THREE.LinearFilter;

      const material = new THREE.ShaderMaterial({
        uniforms: {
          u_texture: { value: texture },
          u_domXY: { value: new THREE.Vector2(0, 0) },
          u_domWH: { value: new THREE.Vector2(1, 1) },
          u_texSize: { value: uTexSize },
          u_resolution: sharedUniforms.u_resolution,
          u_scrollOffset: sharedUniforms.u_scrollOffset,
          u_time: sharedUniforms.u_time,
          u_strength: sharedUniforms.u_strength,
          u_scrollDir: sharedUniforms.u_scrollDir,
          u_mode: sharedUniforms.u_mode,
          u_hover: { value: 0 },
          u_rands: { value: new THREE.Vector4(Math.random(), Math.random(), Math.random(), Math.random()) },
          u_id: { value: index },
        },
        vertexShader,
        fragmentShader,
        side: THREE.DoubleSide,
      });

      const mesh = new THREE.Mesh(geometry, material);
      mesh.frustumCulled = false;
      sceneSync.add(mesh);

      const item = {
        domContainer,
        mesh,
        width: 1,
        height: 1,
        x: 0,
        y: 0,
        hoverTarget: 0,
        hoverCurrent: 0,
      };

      domContainer.addEventListener('pointerenter', () => {
        item.hoverTarget = 1;
      });
      domContainer.addEventListener('pointerleave', () => {
        item.hoverTarget = 0;
      });

      itemList.push(item);
    });
  }

  function updateItemPositions() {
    const sx = window.scrollX;
    const sy = window.scrollY;

    for (let i = 0; i < itemList.length; i++) {
      const item = itemList[i];
      const rect = item.domContainer.getBoundingClientRect();
      item.width = rect.width;
      item.height = rect.height;
      item.x = rect.left + sx;
      item.y = rect.top + sy;
      item.mesh.material.uniforms.u_domWH.value.set(item.width, item.height);
    }
  }

  function onResize() {
    viewportWidth = domWrapper.clientWidth || window.innerWidth;
    viewportHeight = window.innerHeight;
    const basePadding = viewportWidth <= 760 ? 0.14 : 0.25;
    padding = isFixedWithPadding && !isNoFix ? basePadding : 0;
    canvasHeight = viewportHeight * (1 + padding * 2);

    resolution.set(viewportWidth, canvasHeight);
    renderer.setPixelRatio(getDpr());
    renderer.setSize(viewportWidth, canvasHeight, false);
    canvas.style.width = `${viewportWidth}px`;
    canvas.style.height = `${canvasHeight}px`;

    scrollOffset.set(window.scrollX, window.scrollY - viewportHeight * padding);
    hero3D.resize(viewportWidth, viewportHeight, scrollOffset.y, canvasHeight);
    updateItemPositions();
  }

  function updateCanvasPosition() {
    if (!isNoFix) {
      canvas.style.transform = `translate3d(${scrollOffset.x}px, ${scrollOffset.y}px, 0)`;
    } else {
      canvas.style.transform = 'translate3d(0, 0, 0)';
    }
  }

  function animate() {
    rafId = requestAnimationFrame(animate);
    if (isContextLost) return;

    const scrollY = window.scrollY;
    const scrollDelta = scrollY - prevScrollY;
    if (Math.abs(scrollDelta) > 0.1) {
      scrollDir = scrollDelta > 0 ? 1 : -1;
    }

    const now = performance.now() / 1000;
    const dt = Math.min(0.05, Math.max(0.001, now - time));
    time = now;

    // Velocity-driven shader strength
    const targetStrength = (Math.abs(scrollDelta) * 8.5) / Math.max(viewportHeight, 1);
    strength *= Math.exp(-dt * 9.5);
    strength += Math.min(targetStrength, 3.5);

    sharedUniforms.u_time.value += dt;
    sharedUniforms.u_strength.value = Math.min(1.0, strength);
    sharedUniforms.u_scrollDir.value = scrollDir;
    sharedUniforms.u_mode.value = shaderMode;

    const paddedY = scrollY - viewportHeight * padding;
    scrollOffset.set(window.scrollX, paddedY);
    updateCanvasPosition();

    // Sync Hero 3D camera view offset to current padded canvas window
    hero3D.resize(viewportWidth, viewportHeight, paddedY, canvasHeight);
    hero3D.update(dt, sharedUniforms.u_time.value, scrollY, viewportHeight, sharedUniforms.u_strength.value);

    // Update DOM-synced planes & visibility culling (re-read bounding rect to eliminate any CSS transition drift)
    const sx = window.scrollX;
    const canvasTop = paddedY;
    const canvasBottom = canvasTop + canvasHeight;

    for (let i = 0; i < itemList.length; i++) {
      const item = itemList[i];
      const rect = item.domContainer.getBoundingClientRect();
      item.width = rect.width;
      item.height = rect.height;
      item.x = rect.left + sx;
      item.y = rect.top + scrollY;
      item.mesh.material.uniforms.u_domWH.value.set(item.width, item.height);

      item.hoverCurrent += (item.hoverTarget - item.hoverCurrent) * (1 - Math.exp(-dt * 10));
      item.mesh.material.uniforms.u_hover.value = item.hoverCurrent;
      item.mesh.material.uniforms.u_domXY.value.set(item.x, item.y);

      if (Math.random() > Math.exp(-dt * 22 * (1 + strength))) {
        item.mesh.material.uniforms.u_rands.value.set(
          Math.random(),
          Math.random(),
          Math.random(),
          Math.random()
        );
      }

      item.mesh.visible = item.y < canvasBottom && item.y + item.height > canvasTop;
    }

    // Unified single-canvas render: 3D Hero first, then DOM-synced photo layer
    renderer.clear();
    if (scrollY < viewportHeight * 1.65) {
      renderer.render(hero3D.scene, hero3D.camera);
    }
    renderer.clearDepth();
    renderer.render(sceneSync, orthoCam);

    prevScrollY = scrollY;
  }

  function setSyncMode({ noFix, fixedWithPadding }) {
    isNoFix = Boolean(noFix);
    isFixedWithPadding = Boolean(fixedWithPadding);
    document.documentElement.classList.toggle('no-fix', isNoFix);
    onResize();
  }

  function setShaderMode(modeIndex) {
    shaderMode = modeIndex;
  }

  let lastVvWidth = window.visualViewport ? window.visualViewport.width : window.innerWidth;
  let lastVvHeight = window.visualViewport ? window.visualViewport.height : window.innerHeight;
  const onVisualResize = () => {
    if (!window.visualViewport) return;
    const dw = Math.abs(window.visualViewport.width - lastVvWidth);
    const dh = Math.abs(window.visualViewport.height - lastVvHeight);
    if (dw > 2 || dh > 18) {
      lastVvWidth = window.visualViewport.width;
      lastVvHeight = window.visualViewport.height;
      onResize();
    }
  };

  setupImageMeshes();
  const onOrientationChange = () => setTimeout(onResize, 120);
  window.addEventListener('resize', onResize, { passive: true });
  window.addEventListener('orientationchange', onOrientationChange, { passive: true });
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', onVisualResize, { passive: true });
  }
  if (window.ResizeObserver) {
    new ResizeObserver(onResize).observe(domWrapper);
  }
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(onResize);
  }

  onResize();
  animate();

  return {
    setSyncMode,
    setShaderMode,
    setInspectMode: hero3D.setInspectMode,
    setViewPreset: hero3D.setViewPreset,
    setLightingPreset: hero3D.setLightingPreset,
    refreshLayout: onResize,
    destroy() {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onOrientationChange);
      if (window.visualViewport) {
        window.visualViewport.removeEventListener('resize', onVisualResize);
      }
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      hero3D.dispose();
      renderer.dispose();
    },
  };
}
