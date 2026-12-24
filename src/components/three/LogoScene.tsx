'use client';
import { useMemo, useRef, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { brushedTexture, ringGeometry } from './materials';
import { Studio } from './Studio';

type Progress = { current: number };
type Pose = { p: THREE.Vector3; q: THREE.Quaternion };
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const Q = (x: number, y: number, z: number) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));
const spin = (a: number) => new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), a).multiply(Q(0, 0.25, 0));
const smooth = (x: number) => { const t = Math.min(Math.max(x, 0), 1); return t * t * t * (t * (6 * t - 15) + 10); };

/** Assembled pose. The slight tilt of each bar is what makes the weave physically possible. */
const HOME: Pose[] = [{ p: V(0, 0, 0), q: Q(0, 0, 0) }, { p: V(0, 0, 0.06), q: spin(Math.PI / 4) }, { p: V(0, 0, -0.06), q: spin(-Math.PI / 4) }];
const ENTRY: Pose[] = [{ p: V(0.4, -0.6, -11), q: Q(3.4, 1.2, 0.4) }, { p: V(-7, 3.4, 1), q: Q(1.2, 3.2, 1.4) }, { p: V(7, -2.8, 1.4), q: Q(-1.4, -3.4, 1) }];
/** In each story scene one element comes forward and two step back. Order: ring, blue bar, titanium bar. */
const FOCUS: Pose[][] = [
  [{ p: V(1.3, 0.9, -2.6), q: Q(1.1, 0.5, 0) }, { p: V(0, 0, 1.2), q: Q(0.5, 0.5, 1.25) }, { p: V(-1.6, -1.2, -2.2), q: Q(0.2, 0.9, 0.5) }],
  [{ p: V(0, 0, 0.9), q: Q(-0.95, 0.5, 0.1) }, { p: V(1.6, 1.3, -2.4), q: Q(0.3, 0.8, 1.9) }, { p: V(-1.5, -1.3, -2), q: Q(0.2, 1, -0.4) }],
  [{ p: V(-1.4, 1, -2.6), q: Q(1.2, -0.4, 0) }, { p: V(1.4, -1.4, -2.2), q: Q(0.4, 0.4, 0.3) }, { p: V(0, 0, 1.1), q: Q(0.55, -0.55, -0.7) }],
];

const FRAG = `precision highp float; varying vec2 v; uniform float t, a, k, s; uniform vec2 m;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
void main(){
  vec2 p = vec2(v.x*a, v.y); vec2 c = vec2(m.x*a*.35 + .4*a*s*step(1.,a), m.y*.25 + (1.-step(1.,a))*.35);
  float d = length((p-c)*vec2(.62,1.)); float core = exp(-d*d*1.9);
  float beam = exp(-pow((p.x*.42*s + p.y - .22*sin(t*.12) - m.y*.12)*2.3, 2.)) * smoothstep(1.7*a, -.1, abs(p.x-.3*a*s));
  float g = core*.62 + beam*.16; g += (h(gl_FragCoord.xy)-.5)*.018;
  gl_FragColor = vec4(mix(vec3(.05,.15,.36), vec3(.6,.66,.74), k), clamp(g*mix(.6,.3,k), 0., 1.));
}`;

/** Full-screen GLSL light field behind the symbol. Leans towards the cursor. */
function LightField({ light, rtl }: { light: boolean; rtl: boolean }) {
  const ref = useRef<THREE.ShaderMaterial>(null);
  const uniforms = useMemo(() => ({ t: { value: 0 }, m: { value: new THREE.Vector2() }, a: { value: 1 }, k: { value: 0 }, s: { value: 1 } }), []);
  useFrame((st) => {
    const u = ref.current?.uniforms; if (!u) return;
    u.t.value = st.clock.elapsedTime; u.a.value = st.size.width / st.size.height; u.k.value = light ? 1 : 0; u.s.value = rtl ? -1 : 1; u.m.value.lerp(st.pointer, 0.04);
  });
  return (
    <mesh renderOrder={-1} frustumCulled={false}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial ref={ref} uniforms={uniforms} depthTest={false} depthWrite={false} transparent vertexShader="varying vec2 v; void main(){ v = uv*2.-1.; gl_Position = vec4(position.xy, 0., 1.); }" fragmentShader={FRAG} />
    </mesh>
  );
}

function Symbol({ progress, onReady, rtl }: { progress: Progress; onReady?: () => void; rtl: boolean }) {
  const parts = useRef<(THREE.Group | null)[]>([]); const root = useRef<THREE.Group>(null); const lamp = useRef<THREE.PointLight>(null);
  const start = useRef<number | null>(null); const { viewport } = useThree();
  const { ring, tex } = useMemo(() => ({ ring: ringGeometry(), tex: brushedTexture() }), []);
  useEffect(() => () => { ring.dispose(); tex.dispose(); }, [ring, tex]);
  const tp = useMemo(() => new THREE.Vector3(), []); const tq = useMemo(() => new THREE.Quaternion(), []);

  useFrame((s, dt) => {
    const now = s.clock.elapsedTime, pointer = s.pointer;
    if (start.current === null) { start.current = now; onReady?.(); }
    const age = now - start.current; const x = progress.current * 4; // 0 hero, 1..3 story, 4 reassembled
    parts.current.forEach((g, i) => {
      if (!g) return;
      const intro = smooth((age - i * 0.16) / 2.3);
      tp.copy(ENTRY[i].p).lerp(HOME[i].p, intro); tq.copy(ENTRY[i].q).slerp(HOME[i].q, intro);
      for (let k = 0; k < 4; k++) { const e = smooth((x - k - 0.25) / 0.6); if (e <= 0) break; const to = k < 3 ? FOCUS[k][i] : HOME[i]; tp.lerp(to.p, e); tq.slerp(to.q, e); }
      g.position.copy(tp); g.quaternion.copy(tq);
    });
    const r = root.current;
    if (r) {
      const wide = viewport.aspect > 1; const story = smooth((x - 0.25) / 0.6) * (1 - smooth((x - 3.25) / 0.6));
      r.position.set(wide ? viewport.width * 0.25 * (rtl ? -1 : 1) : 0, wide ? 0 : viewport.height * 0.2, 0);
      r.scale.setScalar((wide ? Math.min(viewport.height * 0.35, viewport.width * 0.205) : Math.min(viewport.width * 0.36, viewport.height * 0.19)) * (1 + story * 0.12));
      const ease = 1 - Math.pow(0.02, dt);
      r.rotation.y += (pointer.x * 0.32 + Math.sin(now * 0.45) * 0.13 - r.rotation.y) * ease;
      r.rotation.x += (-pointer.y * 0.2 + Math.cos(now * 0.38) * 0.05 - r.rotation.x) * ease;
    }
    lamp.current?.position.lerp(tp.set(pointer.x * viewport.width * 0.5, pointer.y * viewport.height * 0.5, 2.4), 0.08);
  });

  const bar = (i: 1 | 2, color: string) => (
    <group ref={(g) => { parts.current[i] = g; }}>
      <RoundedBox args={[2.24, 0.22, 0.095]} radius={0.014} smoothness={4}>
        <meshPhysicalMaterial color={color} metalness={1} roughness={0.34} bumpMap={tex} bumpScale={0.35} envMapIntensity={1.35} clearcoat={0.25} clearcoatRoughness={0.3} />
      </RoundedBox>
    </group>
  );
  return (
    <>
      <pointLight ref={lamp} intensity={9} distance={9} color="#a9c8ff" />
      <group ref={root}>
        <group ref={(g) => { parts.current[0] = g; }}>
          <mesh geometry={ring}><meshPhysicalMaterial color="#c4cdd8" metalness={1} roughness={0.32} bumpMap={tex} bumpScale={0.3} envMapIntensity={1.3} /></mesh>
        </group>
        {bar(1, '#1f6fff')}
        {bar(2, '#8e9aab')}
      </group>
    </>
  );
}

export default function LogoScene({ progress, active, light, rtl, onReady }: { progress: Progress; active: boolean; light: boolean; rtl: boolean; onReady?: () => void }) {
  return (
    <Canvas aria-hidden dpr={[1, 1.75]} frameloop={active ? 'always' : 'never'} camera={{ position: [0, 0, 6], fov: 34 }} gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }} style={{ pointerEvents: 'none' }} eventSource={document.documentElement} eventPrefix="client">
      <LightField light={light} rtl={rtl} />
      <Studio />
      <Symbol progress={progress} onReady={onReady} rtl={rtl} />
    </Canvas>
  );
}
