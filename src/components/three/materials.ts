import * as THREE from 'three';

/** Fine directional scratches, drawn once at runtime. No image download. */
export function brushedTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512;
  const g = c.getContext('2d')!; g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 512);
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 1500; i++) {
    const v = Math.floor(90 + rnd() * 90); g.fillStyle = `rgba(${v},${v},${v},${0.25 + rnd() * 0.4})`;
    g.fillRect(rnd() * 256 - 60, rnd() * 512, 60 + rnd() * 256, 0.6 + rnd() * 1.1);
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}

/** Beveled ring with polar UVs so the brushing runs around it. */
export function ringGeometry(r = 0.8, w = 0.11, depth = 0.09): THREE.BufferGeometry {
  const s = new THREE.Shape().absarc(0, 0, r + w - 0.014, 0, Math.PI * 2, false) as THREE.Shape;
  s.holes.push(new THREE.Path().absarc(0, 0, r - w + 0.014, 0, Math.PI * 2, true) as THREE.Path);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.014, bevelThickness: 0.014, bevelSegments: 4, curveSegments: 96 });
  g.translate(0, 0, -depth / 2);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); uv.setXY(i, (Math.atan2(y, x) / Math.PI) * 3, Math.hypot(x, y) * 2.2); }
  return g;
}
