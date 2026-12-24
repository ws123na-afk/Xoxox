'use client';
import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { Studio } from './Studio';

/** A procedural 8x4 transit mixer. Generic shape, not a copy of any maker's truck. Front points to -x. */
type V3 = [number, number, number];
const smooth = (x: number) => { const t = Math.min(Math.max(x, 0), 1); return t * t * t * (t * (6 * t - 15) + 10); };
const ZERO: V3 = [0, 0, 0];
/** Offset of each part in the four scenes: driving, Technology, Mobility, Industrial. It is whole again at the end. */
const MOVE: Record<string, V3[]> = {
  cab: [ZERO, ZERO, [-1.5, 0.35, 0], ZERO], drum: [ZERO, ZERO, ZERO, [0.1, 1.55, 0]], rear: [ZERO, ZERO, ZERO, [1.5, 0.5, 0]], tank: [ZERO, ZERO, ZERO, [-0.5, 1, 0]], frame: [ZERO, ZERO, ZERO, [0, 0.35, 0]], wheel: [ZERO, ZERO, [0, -0.15, 1.35], ZERO],
};
const TURN = [-0.5, 0.62, -0.78, 0.42]; const LIFT = [0.12, 0.42, 0.3, 0.16];
const AXLES = [{ x: -3.55, dual: false }, { x: -2.05, dual: false }, { x: 2.05, dual: true }, { x: 3.3, dual: true }];
const lerpScenes = (vals: number[], w: number[]) => { let v = vals[0]; for (let k = 1; k < 4; k++) v += (vals[k] - v) * w[k]; return v + (vals[0] - v) * w[4]; };

const PAINT = { color: '#1668ec', metalness: 0.25, roughness: 0.32 }; const STEEL = { color: '#dfe4ea', metalness: 0.35, roughness: 0.4 }; const DARK = { color: '#3a4150', metalness: 0.5, roughness: 0.55 }; const RUBBER = { color: '#23262c', metalness: 0, roughness: 0.85 };

function Wheel({ glow }: { glow: { current: number } }) {
  const m = useRef<THREE.MeshStandardMaterial>(null);
  const tyre = useMemo(() => { const g = new THREE.LatheGeometry([[0.3, -0.15], [0.47, -0.17], [0.53, -0.13], [0.545, 0], [0.53, 0.13], [0.47, 0.17], [0.3, 0.15], [0.3, -0.15]].map(([r, y]) => new THREE.Vector2(r, y)), 48); g.rotateX(Math.PI / 2); return g; }, []);
  useEffect(() => () => tyre.dispose(), [tyre]);
  useFrame(() => { if (m.current) m.current.emissiveIntensity = glow.current * 1.1; });
  return <group>
    <mesh geometry={tyre}><meshStandardMaterial ref={m} {...RUBBER} emissive="#1668ec" emissiveIntensity={0} side={THREE.DoubleSide} /></mesh>
    <mesh rotation-x={Math.PI / 2}><cylinderGeometry args={[0.31, 0.31, 0.2, 40]} /><meshStandardMaterial {...STEEL} metalness={0.8} /></mesh>
    <mesh rotation-x={Math.PI / 2}><cylinderGeometry args={[0.12, 0.15, 0.34, 24]} /><meshStandardMaterial {...DARK} /></mesh>
    {Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2; return <mesh key={i} position={[Math.cos(a) * 0.21, Math.sin(a) * 0.21, 0]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.022, 0.022, 0.26, 8]} /><meshStandardMaterial color="#6d7787" metalness={0.8} roughness={0.3} /></mesh>; })}
  </group>;
}
function Drum() {
  const { body, helix } = useMemo(() => {
    const prof: [number, number][] = [[0.02, -2.45], [0.5, -2.45], [0.62, -2.35], [1.12, -1.55], [1.34, -0.55], [1.34, 0.3], [1.16, 1.2], [0.72, 2.3], [0.66, 2.5], [0.56, 2.5], [0.56, 2.3]];
    const b = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 72); b.rotateZ(-Math.PI / 2);
    const rad = (x: number) => { for (let i = 2; i < 8; i++) if (x <= prof[i + 1][1]) { const [r0, x0] = prof[i], [r1, x1] = prof[i + 1]; return r0 + ((r1 - r0) * (x - x0)) / (x1 - x0); } return 0.7; };
    const h = [0, Math.PI].map((o) => { const pts = Array.from({ length: 130 }, (_, i) => { const t = i / 129, x = -2.1 + t * 4.2, a = o + t * Math.PI * 3.2, r = rad(x) + 0.005; return new THREE.Vector3(x, Math.cos(a) * r, Math.sin(a) * r); }); return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 260, 0.06, 8); });
    return { body: b, helix: h };
  }, []);
  useEffect(() => () => { body.dispose(); helix.forEach((g) => g.dispose()); }, [body, helix]);
  return <><mesh geometry={body}><meshStandardMaterial {...STEEL} side={THREE.DoubleSide} /></mesh>{helix.map((g, i) => <mesh key={i} geometry={g}><meshStandardMaterial {...PAINT} /></mesh>)}</>;
}
function Cab() {
  const geo = useMemo(() => {
    const s = new THREE.Shape(); s.moveTo(-0.85, 0); s.lineTo(-0.88, 1.05); s.quadraticCurveTo(-0.88, 1.15, -0.84, 1.25); s.lineTo(-0.62, 2.05); s.quadraticCurveTo(-0.57, 2.2, -0.4, 2.2); s.lineTo(0.72, 2.2); s.quadraticCurveTo(0.85, 2.2, 0.85, 2.05); s.lineTo(0.85, 0); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 2.1, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 4 }); g.translate(0, 0, -1.05); return g;
  }, []);
  const side = useMemo(() => { const s = new THREE.Shape(); s.moveTo(-0.62, 1.2); s.lineTo(-0.44, 1.95); s.lineTo(0.42, 1.95); s.lineTo(0.42, 1.2); s.closePath(); return new THREE.ShapeGeometry(s); }, []);
  useEffect(() => () => { geo.dispose(); side.dispose(); }, [geo, side]);
  const glass = <meshStandardMaterial color="#10151e" metalness={0.6} roughness={0.12} side={THREE.DoubleSide} />;
  return <group position={[-3.3, 0.85, 0]}>
    <mesh geometry={geo}><meshStandardMaterial {...PAINT} /></mesh>
    <mesh geometry={side} position-z={1.108}>{glass}</mesh><mesh geometry={side} position-z={-1.108}>{glass}</mesh>
    <mesh position={[-0.785, 1.63, 0]} rotation-z={-0.268}><boxGeometry args={[0.04, 0.78, 1.86]} />{glass}</mesh>
    <mesh position={[-0.92, 0.72, 0]}><boxGeometry args={[0.05, 0.42, 1.3]} /><meshStandardMaterial {...DARK} /></mesh>
    <RoundedBox args={[0.26, 0.36, 2.26]} radius={0.06} position={[-0.88, 0.05, 0]}><meshStandardMaterial {...DARK} /></RoundedBox>
    {[-0.82, 0.82].map((z) => <mesh key={z} position={[-1.02, 0.1, z]}><boxGeometry args={[0.03, 0.14, 0.36]} /><meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.9} /></mesh>)}
    {[-1.26, 1.26].map((z) => <RoundedBox key={z} args={[0.1, 0.52, 0.2]} radius={0.04} position={[-0.72, 1.5, z]}><meshStandardMaterial {...DARK} /></RoundedBox>)}
    <mesh position={[0.2, 0.55, 1.115]}><boxGeometry args={[0.26, 0.05, 0.03]} /><meshStandardMaterial {...STEEL} /></mesh>
  </group>;
}

/** Tyre position label, drawn into the scene so it leaves with the scene. */
function Tag({ text, mat }: { text: string; mat: (m: THREE.SpriteMaterial | null) => void }) {
  const map = useMemo(() => { const c = document.createElement('canvas'); c.width = 128; c.height = 88; const x = c.getContext('2d')!; x.fillStyle = '#fff'; x.beginPath(); x.roundRect(4, 4, 120, 80, 22); x.fill(); x.fillStyle = '#000'; x.font = "700 48px 'Manrope Variable', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 64, 47); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }, [text]);
  useEffect(() => () => map.dispose(), [map]);
  return <sprite position={[0, 0, 0.35]} scale={[0.52, 0.36, 1]} renderOrder={10}><spriteMaterial ref={mat} map={map} transparent opacity={0} depthTest={false} toneMapped={false} /></sprite>;
}
/** Soft patch under the truck, drawn once. */
function Shadow() {
  const map = useMemo(() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!; const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(0,0,0,.5)'); g.addColorStop(0.55, 'rgba(0,0,0,.24)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); }, []);
  useEffect(() => () => map.dispose(), [map]);
  return <mesh rotation-x={-Math.PI / 2} position={[0, 0.005, 0]} renderOrder={-1}><planeGeometry args={[11.5, 4.6]} /><meshBasicMaterial map={map} transparent depthWrite={false} toneMapped={false} /></mesh>;
}
function Truck({ progress, rtl, onReady }: { progress: { current: number }; rtl: boolean; onReady?: () => void }) {
  const root = useRef<THREE.Group>(null); const g = useRef<Record<string, THREE.Group | null>>({}); const wheels = useRef<(THREE.Group | null)[]>([]); const spin = useRef<(THREE.Group | null)[]>([]); const drum = useRef<THREE.Group>(null); const tags = useRef<(THREE.SpriteMaterial | null)[]>([]);
  const glow = useRef(0); const t0 = useRef<number | null>(null); const { viewport } = useThree(); const set = (k: string) => (n: THREE.Group | null) => { g.current[k] = n; };
  useFrame((s, dt) => {
    const now = s.clock.elapsedTime; if (t0.current === null) { t0.current = now; onReady?.(); }
    const x = progress.current * 4; const w = [1, 0, 0, 0, 0].map((_, k) => (k ? smooth((x - (k - 1) - 0.25) / 0.6) : 1)); const drive = 1 - Math.min(1, w[1]) + w[4]; const enter = smooth((now - t0.current) / 1.8);
    for (const k of Object.keys(MOVE)) { if (k === 'wheel') continue; const n = g.current[k]; if (n) n.position.set(...([0, 1, 2].map((a) => lerpScenes(MOVE[k].map((m) => m[a]), w)) as V3)); }
    const out = lerpScenes(MOVE.wheel.map((m) => m[2]), w), drop = lerpScenes(MOVE.wheel.map((m) => m[1]), w);
    wheels.current.forEach((n, i) => { if (n) n.position.set(0, drop, out * (i % 2 ? -1 : 1)); });
    spin.current.forEach((n) => { if (n) n.rotation.z += dt * (0.25 + 3.2 * drive); }); if (drum.current) drum.current.rotation.x += dt * (0.5 + 0.5 * drive);
    glow.current = lerpScenes([0, 1, 0, 0], w); tags.current.forEach((n) => { if (n) n.opacity = Math.max(0, glow.current * 1.6 - 0.6); });
    const r = root.current; if (!r) return; const wide = viewport.aspect > 1; const size = wide ? Math.min(viewport.width * 0.057, viewport.height * 0.115) : viewport.width * 0.098; const busy = Math.max(lerpScenes([0, 0, 1, 1], w), 0);
    r.scale.setScalar(size * (1 - busy * 0.13)); const side = rtl ? -1 : 1; const home = wide ? viewport.width * 0.165 * side : 0;
    r.position.set(home + (1 - enter) * viewport.width * 0.9 * side, (wide ? -viewport.height * 0.17 : viewport.height * 0.12), 0);
    const e = 1 - Math.pow(0.02, dt); r.rotation.y += (lerpScenes(TURN, w) * side + s.pointer.x * 0.1 - r.rotation.y) * e; r.rotation.x += (lerpScenes(LIFT, w) - s.pointer.y * 0.04 - r.rotation.x) * e;
  });
  const wrap = (k: string, c: ReactNode) => <group ref={set(k)}>{c}</group>; const NAMES = ['1L', '2L', '3L', '4L'];
  return <group ref={root}>
    {[-0.42, 0.42].map((z) => <mesh key={z} position={[0.05, 0.86, z]}><boxGeometry args={[8.3, 0.22, 0.12]} /><meshStandardMaterial {...DARK} /></mesh>)}
    {[-1.2, 0, 1.2, 4.1].map((x) => <mesh key={x} position={[x, 0.86, 0]}><boxGeometry args={[0.12, 0.18, 0.84]} /><meshStandardMaterial {...DARK} /></mesh>)}
    <mesh position={[-0.35, 0.72, 0.86]} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.27, 0.27, 1.2, 32]} /><meshStandardMaterial {...STEEL} metalness={0.8} /></mesh>
    <RoundedBox args={[1.1, 0.46, 0.44]} radius={0.05} position={[-0.35, 0.72, -0.84]}><meshStandardMaterial {...DARK} /></RoundedBox>
    {AXLES.map((a) => <mesh key={a.x} position={[a.x, 0.55, 0]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.09, 0.09, 2, 20]} /><meshStandardMaterial {...DARK} /></mesh>)}
    {[1, -1].map((z) => <RoundedBox key={z} args={[2.75, 0.07, 0.72]} radius={0.03} position={[2.68, 1.2, z * 0.88]}><meshStandardMaterial {...DARK} /></RoundedBox>)}
    {wrap('cab', <Cab />)}
    {wrap('tank', <><mesh position={[-1.95, 1.62, 0]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.36, 0.36, 1.9, 40]} /><meshStandardMaterial {...STEEL} /></mesh>{[-0.6, 0.6].map((z) => <mesh key={z} position={[-1.95, 1.62, z]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.372, 0.372, 0.08, 40]} /><meshStandardMaterial {...PAINT} /></mesh>)}</>)}
    {wrap('frame', <><mesh position={[-1.42, 1.3, 0]}><boxGeometry args={[0.16, 0.86, 1]} /><meshStandardMaterial {...DARK} /></mesh>{[-0.5, 0.5].map((z) => <mesh key={z} position={[2.75, 1.62, z]} rotation-z={0.12}><boxGeometry args={[0.16, 1.4, 0.14]} /><meshStandardMaterial {...DARK} /></mesh>)}<mesh position={[2.8, 1.75, 0]}><boxGeometry args={[0.18, 0.14, 1.2]} /><meshStandardMaterial {...DARK} /></mesh></>)}
    {wrap('drum', <group position={[0.95, 2.35, 0]} rotation-z={0.2}><group ref={drum}><Drum /></group></group>)}
    {wrap('rear', <>
      <mesh position={[3.75, 3.5, 0]} rotation-z={0.15}><cylinderGeometry args={[0.62, 0.3, 0.75, 4, 1, true]} /><meshStandardMaterial {...PAINT} side={THREE.DoubleSide} /></mesh>
      <mesh position={[4.15, 2.0, 0]} rotation-z={0.62}><cylinderGeometry args={[0.3, 0.3, 1.7, 28, 1, true, 0, Math.PI]} /><meshStandardMaterial {...STEEL} side={THREE.DoubleSide} /></mesh>
      {[-0.55, 0.55].map((z) => <mesh key={z} position={[3.6, 2.2, z]} rotation-z={-0.1}><boxGeometry args={[0.09, 2.3, 0.09]} /><meshStandardMaterial {...DARK} /></mesh>)}</>)}
    {AXLES.flatMap((a, i) => [1, -1].map((z, j) => { const n = i * 2 + j; return <group key={n} ref={(e) => { wheels.current[n] = e; }}>{(a.dual ? [1.02, 0.66] : [0.98]).map((d, k) => <group key={k} position={[a.x, 0.55, d * z]}><group ref={(e) => { spin.current[n * 2 + k] = e; }}><Wheel glow={glow} /></group>
      {k === 0 && z === 1 && <Tag text={NAMES[i]} mat={(e) => { tags.current[i] = e; }} />}</group>)}</group>; }))}
    <Shadow />
  </group>;
}
export default function MixerScene({ progress, active, rtl, onReady }: { progress: { current: number }; active: boolean; rtl: boolean; onReady?: () => void }) {
  return <div aria-hidden className="absolute inset-0 overflow-hidden"><Canvas dpr={[1, 1.75]} frameloop={active ? 'always' : 'never'} camera={{ position: [0, 0, 14], fov: 28 }} gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }} style={{ pointerEvents: 'none' }} eventSource={document.documentElement} eventPrefix="client">
    <Studio /><hemisphereLight args={['#ffffff', '#8b94a3', 1.3]} /><directionalLight position={[-5, 8, 8]} intensity={2.2} />
    <Truck progress={progress} rtl={rtl} onReady={onReady} />
  </Canvas></div>;
}
