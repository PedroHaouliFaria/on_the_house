// Página da introdução (cutscene): /introducao.html (npm run dev).
// O jogador só assiste. No fim: "Vamos jogar" leva ao jogo.
//   ?t=<s>        começa nesse instante (para revisar um trecho)
//   ?congela      para as imagens de conferência: congela no instante ?t=, sem clique e sem som
import '@fontsource/cinzel/700.css';
import '@fontsource/cormorant-garamond/500.css';
import '@fontsource/cormorant-garamond/600.css';
import '@fontsource/cormorant-garamond/500-italic.css';
import '@fontsource/cormorant-garamond/600-italic.css';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Bloom, EffectComposer, Noise, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import * as THREE from 'three';
import { createCutscene, type Cutscene } from './cutscene';

const params = new URLSearchParams(location.search);
const T0 = Number(params.get('t') ?? 0);
const FREEZE = params.has('congela');

type Phase = 'loading' | 'ready' | 'playing' | 'end';

function Director({ onReady, onEnd, startRef }: { onReady: () => void; onEnd: () => void; startRef: React.MutableRefObject<(() => void) | null> }) {
  const { gl, scene, camera } = useThree();
  const [cut, setCut] = useState<Cutscene | null>(null);
  useEffect(() => {
    let alive = true;
    const listener = new THREE.AudioListener();
    camera.add(listener);
    document.fonts.ready
      .then(() => Promise.all(['700 40px Cinzel', 'italic 500 40px "Cormorant Garamond"', '600 40px "Cormorant Garamond"', '500 40px "Cormorant Garamond"'].map((f) => document.fonts.load(f))))
      .then(() => createCutscene({ scene, camera: camera as THREE.PerspectiveCamera, renderer: gl, listener, onEnd }))
      .then(async (c) => {
        await c.ready;
        if (!alive) return;
        setCut(c);
        (window as any).__intro = c;
        (window as any).__introCena = scene;
        startRef.current = () => {
          void listener.context.resume();
          c.start(T0);
        };
        if (FREEZE) c.freezeAt(T0);
        onReady();
      })
      .catch((e) => console.error('Falha ao montar a introdução', e));
    return () => {
      alive = false;
      camera.remove(listener);
    };
  }, [gl, scene, camera, onReady, onEnd, startRef]);
  const frames = useRef(0);
  useFrame((_, dt) => {
    if (!cut) return;
    if (FREEZE) {
      cut.freezeAt(T0);
      if (++frames.current === 20) (window as any).__introPronta = true;
      return;
    }
    cut.update(dt);
  });
  return null;
}

function App() {
  const [phase, setPhase] = useState<Phase>('loading');
  const startRef = useRef<(() => void) | null>(null);
  const onReady = useRef(() => setPhase('ready')).current;
  const onEnd = useRef(() => setPhase('end')).current;
  const play = () => {
    startRef.current?.();
    setPhase('playing');
  };
  return (
    <>
      <Canvas
        flat
        shadows
        dpr={[1, 2]}
        gl={{ antialias: true, preserveDrawingBuffer: true }}
        camera={{ fov: 72, near: 0.03, far: 60 }}
        style={{ position: 'fixed', inset: 0 }}
      >
        <color attach="background" args={['#000']} />
        <Director onReady={onReady} onEnd={onEnd} startRef={startRef} />
        <EffectComposer multisampling={4}>
          <Bloom intensity={1.0} luminanceThreshold={0.7} luminanceSmoothing={0.25} mipmapBlur />
          <Vignette darkness={0.8} offset={0.25} />
          <Noise opacity={0.07} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        </EffectComposer>
      </Canvas>
      {!FREEZE && (
        <div className={'tela' + (phase === 'loading' || phase === 'ready' ? '' : ' escondida')} style={{ background: '#000' }}>
          <h1>ON THE HOUSE</h1>
          <p>Use fones de ouvido. Você só precisa assistir.</p>
          <button disabled={phase !== 'ready'} onClick={play}>
            {phase === 'loading' ? 'Carregando…' : 'Assistir'}
          </button>
        </div>
      )}
      <div className={'tela' + (phase === 'end' ? '' : ' escondida')} style={{ background: 'rgba(0,0,0,0.92)' }}>
        <h1>ON THE HOUSE</h1>
        <p>Primeira noite. O primeiro pedido já está esperando.</p>
        <button onClick={() => (location.href = import.meta.env.BASE_URL)}>Vamos jogar</button>
      </div>
    </>
  );
}

// sem StrictMode: a cena é montada uma vez só (o efeito duplo montaria dois cenários)
createRoot(document.getElementById('intro')!).render(<App />);
