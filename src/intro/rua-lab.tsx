// Laboratório da cena 1 da introdução (a rua). Abra /rua.html (npm run dev).
// ?vista=rua|cartaz|porta|cima|encara  ?t=<segundos>  ?fov=<graus> (aproxima, como quem chega o rosto)  (começa o relógio da cena nesse instante)
// Arraste com o mouse para olhar em volta. O jogador nunca anda.
import '@fontsource/cinzel/700.css';
import '@fontsource/cormorant-garamond/500.css';
import '@fontsource/cormorant-garamond/600.css';
import '@fontsource/cormorant-garamond/500-italic.css';
import '@fontsource/cormorant-garamond/600-italic.css';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Bloom, EffectComposer, Noise, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { StrictMode, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import * as THREE from 'three';
import { buildStreet, type StreetScene } from './street';

const VIEWS: Record<string, [number, number, number]> = {
  rua: [0.0, 1.45, -14],
  cartaz: [-0.82, 1.5, -1.5],
  porta: [2.0, 1.3, -1.7],
  cima: [-9, 5.5, -5],
  encara: [-0.3, 1.55, 1.2],
  atras: [-0.5, 1.4, 12],
};
const params = new URLSearchParams(location.search);
const T0 = Number(params.get('t') ?? 0);

function Street() {
  const { gl, scene, camera } = useThree();
  const [street, setStreet] = useState<StreetScene | null>(null);
  useEffect(() => {
    let alive = true;
    document.fonts.ready
      .then(() => Promise.all(['700 40px Cinzel', 'italic 600 40px "Cormorant Garamond"', '600 40px "Cormorant Garamond"'].map((f) => document.fonts.load(f))))
      .then(() => buildStreet(gl))
      .then((s) => {
        if (!alive) return;
        setStreet(s);
        (window as any).__rua = s;
      })
      .catch((e) => console.error('Falha ao montar a rua', e));
    return () => void (alive = false);
  }, [gl]);
  const baked = useRef(false);
  useFrame((state, dt) => {
    if (!street) return;
    if (!baked.current) {
      street.update(T0, 0);
      (street as any).bakeEnv?.(gl, scene);
      baked.current = true;
      const look = VIEWS[params.get('vista') ?? 'rua'] ?? VIEWS.rua;
      camera.position.copy(street.player);
      camera.lookAt(...look);
      if (params.get('fov')) {
        const cam = camera as THREE.PerspectiveCamera;
        cam.fov = Number(params.get('fov'));
        cam.updateProjectionMatrix();
      }
      (window as any).__ruaPronta = true;
      (window as any).__ruaCam = camera;
    }
    street.update(T0 + state.clock.elapsedTime, dt);
  });
  return street ? <primitive object={street.root} /> : null;
}

function Look() {
  const { camera, gl } = useThree();
  useEffect(() => {
    const euler = new THREE.Euler(0, 0, 0, 'YXZ');
    let dragging = false;
    const down = () => {
      dragging = true;
      euler.setFromQuaternion(camera.quaternion, 'YXZ');
    };
    const up = () => (dragging = false);
    const move = (e: PointerEvent) => {
      if (!dragging) return;
      euler.y -= e.movementX * 0.003;
      euler.x = Math.max(-1.3, Math.min(1.3, euler.x - e.movementY * 0.003));
      camera.quaternion.setFromEuler(euler);
    };
    gl.domElement.addEventListener('pointerdown', down);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointermove', move);
    return () => {
      gl.domElement.removeEventListener('pointerdown', down);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointermove', move);
    };
  }, [camera, gl]);
  return null;
}

function App() {
  return (
    <Canvas
      flat
      dpr={[1, 2]}
      gl={{ antialias: true, preserveDrawingBuffer: true }}
      camera={{ fov: 72, near: 0.05, far: 60 }}
      style={{ position: 'fixed', inset: 0 }}
    >
      <color attach="background" args={['#121a29']} />
      <fogExp2 attach="fog" args={['#121a29', 0.068]} />
      <Look />
      <Street />
      {!params.has('semfx') && (
        <EffectComposer multisampling={4}>
          <Bloom intensity={1.1} luminanceThreshold={0.7} luminanceSmoothing={0.25} mipmapBlur />
          <Vignette darkness={0.8} offset={0.25} />
          <Noise opacity={0.07} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        </EffectComposer>
      )}
    </Canvas>
  );
}

createRoot(document.getElementById('rua')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
