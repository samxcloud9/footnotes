/**
 * Procedural 3D leather journal (three.js, no model file).
 * Opening is one progress value 0..1, driven from outside (Motion scroll spring):
 *   0.00-0.18 the strap unwraps from the fore-edge
 *   0.12-0.55 the front cover swings over
 *   0.45-1.00 a few pages turn, curling as they go, to land on the spread
 * The book can be dragged to spin and tilts toward the pointer; it glides back when let go.
 * The render loop only runs while the canvas is on screen.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  W, H, COVER_T, BLOCK_T, TT, OVERHANG, PAGE_W, PAGE_H, SHEETS,
  blankPage, buckleGeometry, coverGeometry, endpaper, endpaperGeometry, journalPage, ribbonGeometry, titlePage, TurningPage,
} from './journalParts';

export interface JournalScene {
  setOpen(v: number): void;
  setIntro(v: number): void;
  setPointer(x: number, y: number): void;
  resize(): void;
  dispose(): void;
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const span = (v: number, a: number, b: number) => clamp01((v - a) / (b - a));
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const COVER_REST = Math.PI - Math.asin((BLOCK_T + COVER_T) / W);
const STRAP_R = TT / 2 + 0.016;
const STRAP_W = 0.46;
const STRAP_FRONT = 1.05;
const PAPER_TINT = 0xd9ccb4;
const STRAP_REST = Math.PI - Math.atan((STRAP_R * 2) / STRAP_FRONT);

function leatherMaterial(load: () => THREE.Texture, repeat: [number, number], offset: [number, number], tint: number) {
  const map = load(); map.colorSpace = THREE.SRGBColorSpace;
  const bump = load(); bump.colorSpace = THREE.NoColorSpace;
  for (const t of [map, bump]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.repeat.set(...repeat); t.offset.set(...offset); }
  return new THREE.MeshPhysicalMaterial({
    map, bumpMap: bump, bumpScale: 1.4, color: tint, roughness: 0.58, metalness: 0,
    sheen: 0.4, sheenColor: new THREE.Color(0x8a5a3a), sheenRoughness: 0.6, clearcoat: 0.15, clearcoatRoughness: 0.55,
  });
}

export function createJournalScene(canvas: HTMLCanvasElement, assets: { leather: string; edges: string }, onReady?: () => void): JournalScene {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = env;
  scene.environmentIntensity = 0.55;

  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);

  scene.add(new THREE.HemisphereLight(0xfff1dc, 0x3b2f24, 0.7));
  const key = new THREE.DirectionalLight(0xffe0bc, 2.6);
  key.position.set(-5, 7, 9);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 8;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  Object.assign(key.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 30 });
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xe46826, 0.9);
  rim.position.set(7, -1, -5);
  scene.add(rim);

  // ── textures ──
  const loader = new THREE.TextureLoader();
  let pending = 7;
  const loaded = () => { if (--pending === 0) { onReady?.(); kick(); } };
  const loadLeather = () => loader.load(assets.leather, loaded, undefined, loaded);
  const edges = loader.load(assets.edges, loaded, undefined, loaded);
  edges.colorSpace = THREE.SRGBColorSpace;
  edges.wrapS = THREE.RepeatWrapping;

  const pages = { title: titlePage(), journal: journalPage(), endpaper: endpaper(), blanks: Array.from({ length: SHEETS }, (_, i) => blankPage(3 + i * 13)) };
  const canvasTextures: THREE.Texture[] = [pages.title, pages.journal, pages.endpaper, ...pages.blanks];
  // Redraw the printed pages once the brand fonts are in.
  document.fonts?.ready.then(() => {
    for (const [tex, make] of [[pages.title, titlePage], [pages.journal, journalPage]] as const) {
      const fresh = make();
      (tex.image as HTMLCanvasElement).getContext('2d')!.drawImage(fresh.image as HTMLCanvasElement, 0, 0);
      tex.needsUpdate = true;
      fresh.dispose();
    }
    kick();
  });

  // ── materials ──
  const leatherMat = leatherMaterial(loadLeather, [1 / W, 1 / H], [0, 0.5], 0xc89a78);   // extruded covers: UVs in book units
  const spineMat = leatherMaterial(loadLeather, [0.18, 1], [0, 0], 0xb88a68);
  const strapMat = leatherMaterial(loadLeather, [0.35, 0.12], [0.3, 0.2], 0xa77a58);
  const edgeMat = new THREE.MeshStandardMaterial({ map: edges, color: 0xf2e6cf, roughness: 0.95 });
  const paperTop = new THREE.MeshStandardMaterial({ map: pages.title, color: PAPER_TINT, roughness: 0.9 });
  const paperPlain = new THREE.MeshStandardMaterial({ color: 0xefe3cc, roughness: 0.95 });
  const endMat = new THREE.MeshStandardMaterial({ map: pages.endpaper, color: PAPER_TINT, roughness: 0.9, side: THREE.BackSide });
  const brass = new THREE.MeshPhysicalMaterial({ color: 0xc9a063, metalness: 1, roughness: 0.28, clearcoat: 0.4 });
  const ribbonMat = new THREE.MeshStandardMaterial({ color: 0xe46826, roughness: 0.48, side: THREE.DoubleSide });
  const stitchMat = new THREE.LineDashedMaterial({ color: 0xd9b98f, dashSize: 0.05, gapSize: 0.04, transparent: true, opacity: 0.7 });

  // ── assembly ──
  const tilt = new THREE.Group();      // pointer tilt, drag spin, idle float
  const book = new THREE.Group();      // slides right as it opens so the spread stays centred
  scene.add(tilt); tilt.add(book);

  const coverGeo = coverGeometry();
  const back = new THREE.Mesh(coverGeo, leatherMat);
  back.position.set(-W / 2, 0, -BLOCK_T / 2 - COVER_T);
  back.castShadow = back.receiveShadow = true;
  book.add(back);

  const spine = new THREE.Mesh(new THREE.CylinderGeometry(TT / 2, TT / 2, H, 28, 1, true, Math.PI, Math.PI), spineMat);
  spine.position.x = -W / 2;
  spine.castShadow = true;
  book.add(spine);
  const spineInner = new THREE.Mesh(new THREE.CylinderGeometry(TT / 2 - 0.02, TT / 2 - 0.02, H - 0.02, 28, 1, true, Math.PI, Math.PI), new THREE.MeshStandardMaterial({ color: 0x2a2018, roughness: 0.9, side: THREE.BackSide }));
  spineInner.position.x = -W / 2;
  book.add(spineInner);

  const block = new THREE.Mesh(new THREE.BoxGeometry(PAGE_W, PAGE_H, BLOCK_T - 0.01), [edgeMat, paperPlain, edgeMat, edgeMat, paperTop, paperPlain]);
  block.position.set(-W / 2 + 0.04 + PAGE_W / 2, 0, 0);
  block.castShadow = block.receiveShadow = true;
  book.add(block);

  // front cover on a hinge at the top of the spine
  const hinge = new THREE.Group();
  hinge.position.set(-W / 2, 0, BLOCK_T / 2);
  book.add(hinge);
  const front = new THREE.Mesh(coverGeo, leatherMat);
  front.castShadow = front.receiveShadow = true;
  hinge.add(front);
  const frontEnd = new THREE.Mesh(endpaperGeometry(), endMat);
  frontEnd.position.z = -0.002;
  hinge.add(frontEnd);
  const inset = 0.15;
  const stitches = new THREE.Line(new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector2(inset, -H / 2 + inset), new THREE.Vector2(W - inset, -H / 2 + inset),
    new THREE.Vector2(W - inset, H / 2 - inset), new THREE.Vector2(inset, H / 2 - inset), new THREE.Vector2(inset, -H / 2 + inset),
  ]), stitchMat);
  stitches.computeLineDistances();
  stitches.position.z = COVER_T + 0.003;
  hinge.add(stitches);
  // buckle tab riveted to the cover
  const tab = new THREE.Mesh(new THREE.BoxGeometry(0.5, STRAP_W - 0.06, 0.025), strapMat);
  tab.position.set(W - 0.98, 0, COVER_T + 0.013);
  tab.castShadow = true;
  hinge.add(tab);
  const buckle = new THREE.Mesh(buckleGeometry(), brass);
  buckle.position.set(W - 0.72, 0, COVER_T + 0.03);
  buckle.castShadow = true;
  hinge.add(buckle);
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.4, 8), brass);
  pin.position.set(W - 0.72, 0, COVER_T + 0.06);
  hinge.add(pin);

  // strap: fixed to the back, wraps the fore-edge, threads the buckle; pivots off the back edge to unwrap
  const strap = new THREE.Group();
  strap.position.set(W / 2, 0, -STRAP_R);
  book.add(strap);
  const wrap = new THREE.Mesh(new THREE.CylinderGeometry(STRAP_R, STRAP_R, STRAP_W, 24, 1, true, 0, Math.PI), strapMat);
  wrap.position.z = STRAP_R;
  wrap.castShadow = true;
  strap.add(wrap);
  const strapFront = new THREE.Mesh(new THREE.BoxGeometry(STRAP_FRONT, STRAP_W, 0.028), strapMat);
  strapFront.position.set(-STRAP_FRONT / 2, 0, STRAP_R * 2 - 0.002);
  strapFront.castShadow = true;
  strap.add(strapFront);
  const strapBack = new THREE.Mesh(new THREE.BoxGeometry(0.7, STRAP_W, 0.028), strapMat);
  strapBack.position.set(W / 2 - 0.35, 0, -STRAP_R - 0.012);
  book.add(strapBack);

  // turning sheets; the last one's back carries the journal page of the final spread
  const sheets = pages.blanks.map((blank, i) => {
    const page = new TurningPage();
    const backTex = i === SHEETS - 1 ? pages.journal : blankPage(90 + i);
    if (backTex !== pages.journal) canvasTextures.push(backTex);
    backTex.wrapS = THREE.RepeatWrapping; backTex.repeat.x = -1; backTex.offset.x = 1;
    const group = new THREE.Group();
    group.position.set(-W / 2 + 0.04, 0, BLOCK_T / 2 + 0.002 + i * 0.0015);
    const frontFace = new THREE.Mesh(page.geometry, new THREE.MeshStandardMaterial({ map: blank, color: PAPER_TINT, roughness: 0.92, side: THREE.FrontSide }));
    const backFace = new THREE.Mesh(page.geometry, new THREE.MeshStandardMaterial({ map: backTex, color: PAPER_TINT, roughness: 0.92, side: THREE.BackSide }));
    frontFace.castShadow = true;
    frontFace.receiveShadow = backFace.receiveShadow = true;
    group.add(frontFace, backFace);
    group.visible = false;
    book.add(group);
    return { page, group, rest: COVER_REST - 0.012 * (i + 1) };
  });

  // bookmark ribbon: tucked in the block, out over the bottom edge, onto the table
  const ribbon = new THREE.Mesh(ribbonGeometry([
    new THREE.Vector3(0.75, -PAGE_H / 2 + 0.5, BLOCK_T / 2 - 0.03),
    new THREE.Vector3(0.76, -PAGE_H / 2 - 0.02, BLOCK_T / 2 - 0.05),
    new THREE.Vector3(0.8, -H / 2 - 0.28, BLOCK_T / 2 - 0.16),
    new THREE.Vector3(0.88, -H / 2 - 0.62, -TT / 2 + 0.03),
    new THREE.Vector3(0.98, -H / 2 - 1.05, -TT / 2 + 0.012),
  ], 0.13), ribbonMat);
  ribbon.castShadow = true;
  book.add(ribbon);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.22 }));
  ground.position.z = -TT / 2 - 0.004;
  ground.receiveShadow = true;
  tilt.add(ground);

  // ── state ──
  const goal = { rx: 0, ry: 0, spin: 0 };
  const shown = { rx: 0, ry: 0, spin: 0 };
  const keys = ['rx', 'ry', 'spin'] as const;
  let open = 0, intro = 0;
  let dragging = false, dragX = 0, spinAtDrag = 0;
  let visible = false;
  const clock = new THREE.Clock();

  const layout = () => {
    strap.rotation.y = ease(span(open, 0, 0.18)) * STRAP_REST;
    const coverT = ease(span(open, 0.12, 0.55));
    hinge.rotation.y = -coverT * COVER_REST;
    for (let i = 0; i < SHEETS; i++) {
      const s = sheets[i];
      const t = ease(span(open, 0.45 + i * 0.1, 0.72 + i * 0.09));
      s.group.visible = t > 0.001;
      if (s.group.visible) s.page.set(t, s.rest);
    }
    book.position.x = coverT * (W / 2 - OVERHANG - 0.55);
  };

  const frameCamera = () => {
    const halfW = THREE.MathUtils.lerp(W * 0.72, W * 1.36, ease(span(open, 0.12, 0.6)));
    const halfH = H * 0.78;
    const vt = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const d = Math.max(halfH / vt, halfW / (vt * camera.aspect)) + 1.2;
    camera.position.set(0, 0.3, d);
    camera.lookAt(0, -0.1, 0);
  };

  const frame = () => {
    const t = clock.getElapsedTime();
    for (const k of keys) {
      const d = goal[k] - shown[k];
      shown[k] = Math.abs(d) > 0.0004 ? shown[k] + d * (dragging && k === 'spin' ? 0.35 : 0.075) : goal[k];
    }
    const settle = 1 - intro;
    tilt.rotation.set(
      -0.62 + shown.rx * 0.12 + open * 0.2 - settle * 0.6,
      shown.ry * 0.2 + shown.spin + settle * 1.1 - open * 0.08,
      -0.12 + open * 0.1 + settle * 0.35 + Math.sin(t * 0.6) * 0.012 * intro,
      'XYZ',
    );
    tilt.position.set(0, Math.sin(t * 0.9) * 0.05 * intro - settle * 2.4, -settle * 4);
    layout();
    frameCamera();
    renderer.render(scene, camera);
  };

  // Only animate while on screen; off screen, a state change renders one still frame.
  const kick = () => { if (!visible) frame(); };
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    renderer.setAnimationLoop(visible ? frame : null);
  });
  io.observe(canvas);

  // drag sideways to spin; vertical moves still scroll the page on touch
  const onDown = (e: PointerEvent) => { dragging = true; dragX = e.clientX; spinAtDrag = goal.spin; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing'; };
  const onMove = (e: PointerEvent) => { if (dragging) goal.spin = spinAtDrag + ((e.clientX - dragX) / canvas.clientWidth) * Math.PI * 1.6; };
  const onUp = (e: PointerEvent) => {
    if (!dragging) return;
    dragging = false; goal.spin = 0; canvas.style.cursor = 'grab';
    if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
  };
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);
  canvas.style.cursor = 'grab';
  canvas.style.touchAction = 'pan-y';

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    kick();
  };
  resize();

  return {
    setOpen(v) { open = clamp01(v); kick(); },
    setIntro(v) { intro = clamp01(v); kick(); },
    setPointer(x, y) { goal.ry = x; goal.rx = y; },
    resize,
    dispose() {
      io.disconnect();
      renderer.setAnimationLoop(null);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose?.();
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        mats.forEach((mat) => {
          const s = mat as THREE.MeshPhysicalMaterial;
          s.map?.dispose(); s.bumpMap?.dispose(); mat.dispose();
        });
      });
      [edges, env, ...canvasTextures].forEach((t) => t.dispose());
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
