/**
 * Geometry and textures for the procedural leather journal.
 * Book space: width along x (spine at -W/2), height along y, thickness along z (front cover faces +z).
 */
import * as THREE from 'three';

export const W = 3.0;
export const H = 4.0;
export const COVER_T = 0.055;
export const BLOCK_T = 0.44;
export const TT = BLOCK_T + COVER_T * 2;
export const OVERHANG = 0.07;
export const PAGE_W = W - OVERHANG - 0.04;
export const PAGE_H = H - OVERHANG * 2;
export const SHEETS = 4;

const INK = '#1B1A22';
const EMBER = '#E46826';
const PAPER = '#F3E9D7';

function canvasTexture(draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, w = 1024, h = 1365): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d')!;
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function paper(g: CanvasRenderingContext2D, w: number, h: number, seed: number) {
  g.fillStyle = PAPER; g.fillRect(0, 0, w, h);
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 3200; i++) {
    g.fillStyle = `rgba(120,96,64,${rnd() * 0.05})`;
    g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2.5, 1);
  }
  const vignette = g.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, w * 0.85);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(110,80,40,0.16)');
  g.fillStyle = vignette; g.fillRect(0, 0, w, h);
}

function ruled(g: CanvasRenderingContext2D, w: number, h: number, top: number) {
  g.strokeStyle = 'rgba(27,26,34,0.11)'; g.lineWidth = 2;
  for (let y = top; y < h - 90; y += 52) { g.beginPath(); g.moveTo(90, y); g.lineTo(w - 90, y); g.stroke(); }
}

function asterisk(g: CanvasRenderingContext2D, x: number, y: number, r: number, width: number) {
  g.save(); g.translate(x, y); g.strokeStyle = EMBER; g.lineCap = 'round'; g.lineWidth = width;
  for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, i % 2 ? -r * 0.86 : -r); g.stroke(); }
  g.restore();
}

/** Right-hand page of the final spread: the brand moment. */
export function titlePage(): THREE.CanvasTexture {
  return canvasTexture((g, w, h) => {
    paper(g, w, h, 7);
    ruled(g, w, h, 300);
    g.fillStyle = INK; g.textAlign = 'center';
    g.font = '700 46px "Chivo Mono", ui-monospace, monospace';
    g.fillText('( YOUR YEAR, IN FOOTNOTES )', w / 2, 190);
    asterisk(g, w / 2, h * 0.5, 230, 40);
    g.font = 'italic 64px "Instrument Serif", Georgia, serif';
    g.fillStyle = INK;
    g.fillText('with the receipts.', w / 2, h - 170);
  });
}

const ENTRIES = [
  ['Jan 08', 'Seed deck v3 done.*'],
  ['Feb 14', 'Twelve investor meetings.'],
  ['Mar 04', 'Hiring loop started.'],
  ['Apr 19', 'Shipped the importer.*'],
  ['Jun 02', 'First week off in a year.'],
  ['Aug 27', 'Said no to a big client.'],
];

/** Left-hand page of the final spread: journal lines with footnote marks. */
export function journalPage(): THREE.CanvasTexture {
  return canvasTexture((g, w, h) => {
    paper(g, w, h, 11);
    ruled(g, w, h, 230);
    g.textAlign = 'left';
    ENTRIES.forEach(([d, t], i) => {
      const y = 200 + i * 132;
      g.fillStyle = '#C24F14'; g.font = '700 32px "Chivo Mono", ui-monospace, monospace';
      g.fillText(d.toUpperCase(), 96, y - 6);
      g.fillStyle = INK; g.font = 'italic 60px "Instrument Serif", Georgia, serif';
      g.fillText(t, 96, y + 56);
    });
    g.strokeStyle = 'rgba(27,26,34,0.4)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(96, h - 250); g.lineTo(380, h - 250); g.stroke();
    g.fillStyle = INK; g.font = '600 32px "Chivo Mono", ui-monospace, monospace';
    g.fillText('* 31 late nights in Q1', 96, h - 196);
    g.fillText('* the quiet win of the year', 96, h - 146);
  });
}

/** Plain ruled sheet for pages that flip past. */
export function blankPage(seed: number): THREE.CanvasTexture {
  return canvasTexture((g, w, h) => { paper(g, w, h, seed); ruled(g, w, h, 200); }, 512, 683);
}

/** Endpaper printed inside the covers. */
export function endpaper(): THREE.CanvasTexture {
  return canvasTexture((g, w, h) => {
    g.fillStyle = '#E7D8BD'; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(228,104,38,0.16)';
    for (let y = 40; y < h; y += 80) for (let x = (y / 80) % 2 ? 40 : 80; x < w; x += 80) {
      g.save(); g.translate(x, y); g.font = '700 34px serif'; g.textAlign = 'center'; g.fillText('*', 0, 12); g.restore();
    }
  }, 512, 683);
}

/** Cover outline: square at the spine, rounded at the fore-edge corners. */
export function coverShape(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, -h / 2);
  s.lineTo(w - r, -h / 2);
  s.quadraticCurveTo(w, -h / 2, w, -h / 2 + r);
  s.lineTo(w, h / 2 - r);
  s.quadraticCurveTo(w, h / 2, w - r, h / 2);
  s.lineTo(0, h / 2);
  s.closePath();
  return s;
}

/** A leather cover board extruded from x=0 (hinge) to x=w, front face at z=COVER_T. */
export function coverGeometry(): THREE.ExtrudeGeometry {
  const g = new THREE.ExtrudeGeometry(coverShape(W, H, 0.2), { depth: COVER_T - 0.02, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.012, bevelSegments: 3, curveSegments: 10 });
  g.translate(0, 0, 0.01);
  return g;
}

/** Inner face of a cover: endpaper inset from the edges. */
export function endpaperGeometry(): THREE.ShapeGeometry {
  const g = new THREE.ShapeGeometry(coverShape(W - 0.12, H - 0.12, 0.16), 8);
  g.translate(0.03, 0, 0);
  normaliseUVs(g, W - 0.12, H - 0.12);
  return g;
}

/** Shape UVs come out in shape units; remap them to 0..1. */
export function normaliseUVs(g: THREE.BufferGeometry, w: number, h: number) {
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / w, uv.getY(i) / h + 0.5);
  uv.needsUpdate = true;
}

/** Rounded rectangular brass buckle frame. */
export function buckleGeometry(): THREE.ExtrudeGeometry {
  const ow = 0.34, oh = 0.5, t = 0.055, r = 0.07;
  const rr = (s: THREE.Shape | THREE.Path, w: number, h: number, rad: number) => {
    s.moveTo(-w / 2 + rad, -h / 2);
    s.lineTo(w / 2 - rad, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + rad);
    s.lineTo(w / 2, h / 2 - rad); s.quadraticCurveTo(w / 2, h / 2, w / 2 - rad, h / 2);
    s.lineTo(-w / 2 + rad, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - rad);
    s.lineTo(-w / 2, -h / 2 + rad); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + rad, -h / 2);
  };
  const shape = new THREE.Shape(); rr(shape, ow, oh, r);
  const hole = new THREE.Path(); rr(hole, ow - t * 2, oh - t * 2, r * 0.5); shape.holes.push(hole);
  return new THREE.ExtrudeGeometry(shape, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 4, curveSegments: 8 });
}

/** A flat ribbon that follows a curve, `width` wide along x. */
export function ribbonGeometry(points: THREE.Vector3[], width: number, segments = 48): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points);
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const p = curve.getPoint(t);
    pos.push(p.x - width / 2, p.y, p.z, p.x + width / 2, p.y, p.z);
    uv.push(0, t, 1, t);
    if (i < segments) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/**
 * A page that bends as it turns. Columns along x are laid out by integrating a direction
 * angle that lags toward the free edge, so the sheet curls instead of swinging like a board.
 */
export class TurningPage {
  readonly geometry: THREE.PlaneGeometry;
  private readonly base: Float32Array;
  private readonly cols: number;

  constructor(cols = 32) {
    this.cols = cols;
    this.geometry = new THREE.PlaneGeometry(PAGE_W, PAGE_H, cols, 1);
    this.geometry.translate(PAGE_W / 2, 0, 0);
    this.base = (this.geometry.attributes.position.array as Float32Array).slice();
  }

  /** turn: 0 flat on the right, 1 flat on the left. rest: final angle short of π (lands on the stack). */
  set(turn: number, rest: number) {
    const pos = this.geometry.attributes.position as THREE.BufferAttribute;
    const theta = turn * rest;
    const curl = Math.sin(turn * Math.PI) * 0.9;
    const step = PAGE_W / this.cols;
    const xs = new Float32Array(this.cols + 1), zs = new Float32Array(this.cols + 1);
    let x = 0, z = 0;
    for (let c = 1; c <= this.cols; c++) {
      const a = theta - curl * (c / this.cols);
      x += Math.cos(a) * step; z += Math.sin(a) * step;
      xs[c] = x; zs[c] = z;
    }
    for (let i = 0; i < pos.count; i++) {
      const c = Math.round(this.base[i * 3] / step);
      pos.setXYZ(i, xs[c], this.base[i * 3 + 1], zs[c]);
    }
    pos.needsUpdate = true;
    this.geometry.computeVertexNormals();
  }
}
