'use client';
import { Environment, Lightformer } from '@react-three/drei';

/** Softbox studio rendered once into an environment map, so metal has something real to reflect. */
export function Studio() {
  return (
    <Environment resolution={256} frames={1}>
      <color attach="background" args={['#05070d']} />
      <Lightformer form="rect" intensity={3.2} position={[0, 4, 1]} scale={[9, 2.4, 1]} />
      <Lightformer form="rect" intensity={1.5} color="#dfe8f5" position={[1.5, 1.4, 6]} scale={[5, 3.4, 1]} />
      <Lightformer form="rect" intensity={7} color="#247bff" position={[-5, 0.6, 1.5]} scale={[4, 1.1, 1]} />
      <Lightformer form="rect" intensity={2.6} color="#c4d6f0" position={[5, -0.6, 0.5]} scale={[5, 0.8, 1]} />
      <Lightformer form="rect" intensity={0.7} color="#4a6fb0" position={[0, -4, 0.1]} scale={[8, 4, 1]} />
    </Environment>
  );
}
