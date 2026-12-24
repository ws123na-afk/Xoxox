'use client';
import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { Assembly, Comp } from '@/content/parts';
import { Studio } from './Studio';

const TONE: Record<Comp['tone'], { color: string; metalness: number; roughness: number }> = {
  steel: { color: '#aab4c2', metalness: 1, roughness: 0.36 }, dark: { color: '#4d586b', metalness: 0.95, roughness: 0.5 },
  blue: { color: '#2a6fe8', metalness: 0.85, roughness: 0.36 }, rubber: { color: '#252b36', metalness: 0.05, roughness: 0.75 }, light: { color: '#e3e8ef', metalness: 1, roughness: 0.2 },
};

/** Revolve a profile around X. Edges stay hard along the profile and smooth around the axis, like a turned part. */
function lathe(pts: [number, number][]) {
  const base = new THREE.LatheGeometry(pts.map(([r, x]) => new THREE.Vector2(Math.max(r, 0.0001), x)), 72);
  base.rotateZ(-Math.PI / 2); const g = base.toNonIndexed(); base.dispose(); g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i += 3) {
    const nx = n.getX(i), nr = Math.sqrt(Math.max(0, 1 - nx * nx)); let out = 0;
    for (let j = 0; j < 3; j++) out += n.getY(i + j) * p.getY(i + j) + n.getZ(i + j) * p.getZ(i + j);
    const sg = out >= 0 ? 1 : -1;
    for (let j = 0; j < 3; j++) { const y = p.getY(i + j), z = p.getZ(i + j), r = Math.hypot(y, z) || 1; n.setXYZ(i + j, nx, (sg * nr * y) / r, (sg * nr * z) / r); }
  }
  return g;
}

/** Numbered pointer drawn into the scene. HTML overlays broke page changes, because the 3D library removed them from the wrong parent. */
function Callout({ no, sel, y }: { no: number; sel: boolean; y: number }) {
  const map = useMemo(() => {
    const c = document.createElement('canvas'); c.width = 96; c.height = 240; const x = c.getContext('2d')!; const stem = no % 2 ? 130 : 50; const top = 240 - stem;
    x.fillStyle = sel ? '#85b5ff' : '#8a8a8a'; x.fillRect(46, top, 4, stem); if (sel) { x.fillStyle = '#1668ec'; x.beginPath(); x.roundRect(10, top - 78, 76, 76, 16); x.fill(); }
    x.fillStyle = sel ? '#fff' : '#d0d0d0'; x.font = "600 50px 'Manrope Variable', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(no), 48, top - 38); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }, [no, sel]);
  useEffect(() => () => map.dispose(), [map]);
  return <sprite position={[0, y, 0]} center={[0.5, 0] as unknown as THREE.Vector2} scale={[0.36, 0.9, 1]} renderOrder={10} raycast={() => null}><spriteMaterial map={map} transparent depthTest={false} toneMapped={false} /></sprite>;
}
const reach = (c: Comp) => Math.max(...c.s.map((s) => (s.k === 'lathe' ? Math.max(...s.pts.map((p) => p[0])) : s.k === 'ringOf' ? s.r + s.rad : s.w * 1.2)));
function Part({ c, no, open, sel, onPick }: { c: Comp; no: number; open: { current: number }; sel: boolean; onPick: (id: string) => void }) {
  const ref = useRef<THREE.Group>(null);
  const geos = useMemo(() => c.s.map((s) => (s.k === 'lathe' ? lathe(s.pts) : null)), [c]);
  useEffect(() => () => geos.forEach((g) => g?.dispose()), [geos]);
  useFrame(() => { if (ref.current) ref.current.position.x = THREE.MathUtils.lerp(c.x, c.ex, open.current); });
  const mat = <meshStandardMaterial {...TONE[c.tone]} side={THREE.DoubleSide} emissive="#247bff" emissiveIntensity={sel ? 0.4 : 0} />;
  return (
    <group ref={ref} onClick={(e) => { if (e.delta < 6) { e.stopPropagation(); onPick(c.id); } }} onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = 'pointer'; }} onPointerOut={() => { document.body.style.cursor = ''; }}>
      <Callout no={no} sel={sel} y={reach(c)} />
      {c.s.map((s, i) => {
        if (s.k === 'lathe') return <mesh key={i} geometry={geos[i]!}>{mat}</mesh>;
        if (s.k === 'ringOf') return <group key={i}>{Array.from({ length: s.n }, (_, j) => { const a = (j / s.n) * Math.PI * 2; return <mesh key={j} position={[0, Math.cos(a) * s.r, Math.sin(a) * s.r]} rotation-z={Math.PI / 2}><cylinderGeometry args={[s.rad, s.rad, s.len, 14]} />{mat}</mesh>; })}</group>;
        return (
          <group key={i}>
            <mesh><boxGeometry args={[s.len, s.w * 1.3, s.w * 0.62]} />{mat}</mesh>
            <mesh position={[s.len / 2, 0, 0]} rotation-x={Math.PI / 2}><cylinderGeometry args={[s.w * 1.15, s.w * 1.15, s.w * 1.3, 36]} />{mat}</mesh>
            <mesh position={[-s.len / 2, 0, 0]}><torusGeometry args={[s.w * 1.7, s.w * 0.55, 14, 40]} />{mat}</mesh>
          </group>
        );
      })}
    </group>
  );
}

/** Eases the explosion and pulls the camera back as the assembly gets longer. */
function Rig({ target, open }: { target: number; open: { current: number } }) {
  useFrame(({ camera, size }, dt) => {
    open.current += (target - open.current) * (1 - Math.pow(0.004, dt));
    const need = Math.max((2.6 + open.current * 4.2) / Math.min(size.width / size.height, 2.1) * 1.75, 5.2);
    camera.position.multiplyScalar(1 + (need / camera.position.length() - 1) * 0.1);
  });
  return null;
}

export default function AssemblyScene({ assembly, open, selected, onPick, active, still }: { assembly: Assembly; open: number; selected: string | null; onPick: (id: string) => void; active: boolean; still: boolean }) {
  const cur = useRef(open);
  return (
    <Canvas dpr={[1, 1.75]} frameloop={active ? 'always' : 'never'} camera={{ position: [3.2, 2.1, 6.2], fov: 30 }} style={{ touchAction: 'pan-y' }} aria-hidden>
      <Studio />
      <hemisphereLight args={["#dbe6f7", "#1a2740", 1.5]} /><directionalLight position={[3, 5, 4]} intensity={2.4} />
      <group key={assembly.id}>{assembly.comps.map((c, i) => <Part key={c.id} no={i + 1} c={c} open={cur} sel={selected === c.id} onPick={onPick} />)}</group>
      <Rig target={open} open={cur} />
      <OrbitControls enableZoom={false} enablePan={false} autoRotate={!still && !selected} autoRotateSpeed={0.5} minPolarAngle={0.7} maxPolarAngle={2.2} />
    </Canvas>
  );
}
