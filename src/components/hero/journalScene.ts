/**
 * Procedural 3D leather journal (three.js, no model file).
 * - Cover: leather texture + bump; strap and brass buckle; ember ribbon.
 * - Page block: page-edge texture on the sides, cream paper on top.
 * - Inside page: canvas texture with a ruled page and the ember asterisk.
 * Interaction: pointer tilts the book (glide, not snap); `setOpen(0..1)` swings the cover.
 * Renders on demand: the loop stops when everything has settled (no idle animation).
 */
import * as THREE from 'three';

export interface JournalScene {
  setOpen(v: number): void;
  setPointer(x: number, y: number): void; // -1..1
  resize(): void;
  dispose(): void;
}

const W = 3.0, H = 4.0, COVER_T = 0.06, BLOCK_T = 0.42;

function pageTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 768; c.height = 1024;
  const g = c.getContext('2d')!;
  g.fillStyle = '#F4EBDB'; g.fillRect(0, 0, c.width, c.height);
  // paper fibres
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(120,100,70,${Math.random() * 0.05})`; g.fillRect(Math.random() * c.width, Math.random() * c.height, 1 + Math.random() * 2, 1); }
  g.strokeStyle = 'rgba(27,26,34,0.12)'; g.lineWidth = 2;
  for (let y = 210; y < 960; y += 46) { g.beginPath(); g.moveTo(80, y); g.lineTo(700, y); g.stroke(); }
  // the asterisk, large, ember
  g.save(); g.translate(384, 520); g.strokeStyle = '#E46826'; g.lineCap = 'round'; g.lineWidth = 26;
  for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, i % 2 ? -150 : -175); g.stroke(); }
  g.restore();
  g.fillStyle = '#1B1A22'; g.font = '600 34px "Chivo Mono", monospace'; g.textAlign = 'center';
  g.fillText('( YOUR YEAR, IN FOOTNOTES )', 384, 140);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

export function createJournalScene(canvas: HTMLCanvasElement, assets: { leather: string; edges: string }, onReady?: () => void): JournalScene {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.3;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0.6, 13);

  scene.add(new THREE.HemisphereLight(0xfff3e0, 0x3a3026, 1.0));
  const key = new THREE.DirectionalLight(0xffe2c0, 2.4);
  key.position.set(-4, 6, 7); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 6;
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 });
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xe46826, 0.5); rim.position.set(6, -2, -4); scene.add(rim);

  const loader = new THREE.TextureLoader();
  let pending = 2;
  const done = () => { if (--pending === 0) { onReady?.(); kick(); } };
  const leather = loader.load(assets.leather, done, undefined, done);
  leather.colorSpace = THREE.SRGBColorSpace; leather.wrapS = leather.wrapT = THREE.RepeatWrapping; leather.anisotropy = 8;
  const edges = loader.load(assets.edges, done, undefined, done);
  edges.colorSpace = THREE.SRGBColorSpace; edges.wrapS = THREE.RepeatWrapping;

  const leatherMat = new THREE.MeshStandardMaterial({ map: leather, bumpMap: leather, bumpScale: 0.6, roughness: 0.62, metalness: 0.05, color: 0xffffff });
  const paperMat = new THREE.MeshStandardMaterial({ color: 0xf1e6d2, roughness: 0.95 });
  const edgeMat = new THREE.MeshStandardMaterial({ map: edges, roughness: 0.95 });
  const pageMat = new THREE.MeshStandardMaterial({ map: pageTexture(), roughness: 0.92 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xb08d57, metalness: 0.85, roughness: 0.32 });
  const ribbonMat = new THREE.MeshStandardMaterial({ color: 0xe46826, roughness: 0.55 });

  const book = new THREE.Group();
  scene.add(book);

  // back cover
  const back = new THREE.Mesh(new THREE.BoxGeometry(W + 0.12, H + 0.12, COVER_T), leatherMat);
  back.position.z = -BLOCK_T / 2 - COVER_T / 2; back.castShadow = true; book.add(back);
  // spine
  const spine = new THREE.Mesh(new THREE.BoxGeometry(COVER_T, H + 0.12, BLOCK_T + COVER_T * 2), leatherMat);
  spine.position.x = -(W + 0.12) / 2; book.add(spine);
  // page block: sides use edge texture, top face uses paper
  const blockMats = [edgeMat, edgeMat, edgeMat, edgeMat, pageMat, paperMat];
  const block = new THREE.Mesh(new THREE.BoxGeometry(W - 0.08, H - 0.1, BLOCK_T), blockMats);
  block.position.x = 0.02; block.castShadow = true; book.add(block);

  // front cover on a hinge at the spine
  const hinge = new THREE.Group();
  hinge.position.set(-(W + 0.12) / 2, 0, BLOCK_T / 2 + COVER_T / 2);
  book.add(hinge);
  const front = new THREE.Mesh(new THREE.BoxGeometry(W + 0.12, H + 0.12, COVER_T), [leatherMat, leatherMat, leatherMat, leatherMat, leatherMat, paperMat]);
  front.position.x = (W + 0.12) / 2; front.castShadow = true; hinge.add(front);
  // strap + buckle on the cover's right edge
  const strap = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.42, 0.04), leatherMat);
  strap.position.set(W + 0.12 - 0.35, 0, COVER_T / 2 + 0.02); hinge.add(strap);
  const buckle = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.035, 12, 32), brass);
  buckle.scale.set(1, 1.3, 1); buckle.position.set(W + 0.12 - 0.55, 0, COVER_T / 2 + 0.06); hinge.add(buckle);
  // ribbon hanging from the top of the page block
  const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.6, 0.01), ribbonMat);
  ribbon.position.set(0.7, H / 2 + 0.55, 0); ribbon.rotation.z = -0.12; book.add(ribbon);

  // soft contact shadow plane
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.ShadowMaterial({ opacity: 0.18 }));
  ground.position.z = -BLOCK_T / 2 - COVER_T - 0.02; ground.receiveShadow = true; book.add(ground);

  book.rotation.set(-0.3, 0.5, -0.06);

  // state with glide easing (shown += (goal - shown) * k)
  const goal = { open: 0, rx: 0, ry: 0, intro: 1 };
  const shown = { open: 0, rx: 0, ry: 0, intro: 0 };
  let raf = 0;
  const frame = () => {
    raf = 0;
    let moving = false;
    (Object.keys(goal) as (keyof typeof goal)[]).forEach((p) => {
      const k = p === 'intro' ? 0.045 : 0.08; // intro: slow rise into focus (playbook)
      const d = goal[p] - shown[p];
      if (Math.abs(d) > 0.0005) { shown[p] += d * k; moving = true; } else shown[p] = goal[p];
    });
    const intro = 1 - shown.intro;
    hinge.rotation.y = -shown.open * Math.PI * 0.82;
    book.rotation.x = -0.42 + shown.rx * 0.1 + shown.open * 0.12 - intro * 0.5;
    book.rotation.y = 0.42 + shown.ry * 0.22 - shown.open * 0.5 + intro * 0.9;
    book.rotation.z = -0.08 + intro * 0.25;
    book.position.set(shown.open * 1.35, -intro * 2.2, -intro * 3 - shown.open * 1.6);
    renderer.render(scene, camera);
    if (moving) raf = requestAnimationFrame(frame);
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // keep the whole book in frame on narrow screens (never cut mid-object)
    camera.position.z = w / h < 0.8 ? 15 : w / h < 1.1 ? 12.5 : 11;
    camera.updateProjectionMatrix();
    kick();
  };
  resize();

  return {
    setOpen(v) { goal.open = Math.max(0, Math.min(1, v)); kick(); },
    setPointer(x, y) { goal.ry = x; goal.rx = y; kick(); },
    resize,
    dispose() {
      cancelAnimationFrame(raf);
      scene.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose?.(); });
      [leatherMat, paperMat, edgeMat, pageMat, brass, ribbonMat].forEach((m) => { m.map?.dispose(); m.dispose(); });
      renderer.dispose();
    },
  };
}
