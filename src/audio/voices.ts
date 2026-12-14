// Vozes dos clientes em gibberish (Felipe, 11/12/2026: "prefiro gibberish e nao voz real falando
// coisas reais" e, para os clientes, "Yes, customers too"). Cada cliente tem uma voz estranha
// própria lendo a língua inventada da casa; o sentido vai pela legenda.
// Arquivos: public/audio/clientes_v2/<pedido>_<fala>.ogg = os de public/audio/clientes/ (gerar_falas_clientes.py)
// com o volume normalizado (art/audio/normalizar_vozes.sh), para todos falarem igualmente alto.
import * as THREE from 'three';

/** Fala do cliente, ou o caminho de outra gravação em public/audio (ex.: 'intro_v4/dono_assina4'). */
export type VoiceLine = 'pedido' | 'pergunta' | 'reclama1' | 'reclama2' | 'reclama3' | `${string}/${string}`;

export function createCustomerVoices(listener: THREE.AudioListener, anchor: THREE.Object3D) {
  const loader = new THREE.AudioLoader();
  const buffers = new Map<string, Promise<AudioBuffer | null>>();
  const speaker = new THREE.PositionalAudio(listener);
  speaker.setRefDistance(1.4);
  speaker.setRolloffFactor(1);
  anchor.add(speaker);
  let level = 1;
  let wanted = '';
  let loading = false;

  function load(key: string) {
    let b = buffers.get(key);
    if (!b) {
      b = loader.loadAsync(import.meta.env.BASE_URL + 'audio/' + (key.includes('/') ? key : 'clientes_v2/' + key) + '.ogg').catch(() => null);
      buffers.set(key, b);
    }
    return b;
  }
  return {
    /** Baixa antes as falas de um pedido (o cliente ainda vem pela porta). */
    prefetch(orderId: string, lines: VoiceLine[] = ['pedido', 'reclama1']) {
      for (const l of lines) void load(orderId + '_' + l);
    },
    /** Fala (interrompe a anterior). Se o arquivo ainda não chegou, fala quando chegar. */
    say(orderId: string, line: VoiceLine) {
      const key = line.includes('/') ? line : orderId + '_' + line;
      wanted = key;
      // Sem a reclamação deste nível, usa a do nível de baixo; sem voz nenhuma, fica só a legenda.
      const fallback = line === 'reclama3' ? ['reclama2', 'reclama1'] : line === 'reclama2' ? ['reclama1'] : [];
      const first = async () => {
        if (line.includes('/')) return load(line);
        for (const l of [line, ...fallback]) {
          const b = await load(orderId + '_' + l);
          if (b) return b;
        }
        return null;
      };
      loading = true;
      void first().then((buffer) => {
        if (wanted !== key) return;
        loading = false;
        if (!buffer) return;
        if (speaker.isPlaying) speaker.stop();
        speaker.setBuffer(buffer);
        speaker.setVolume(level);
        speaker.play();
      });
    },
    /** Alguém está falando agora (ou a fala pedida ainda está carregando). */
    speaking() {
      return speaker.isPlaying || loading;
    },
    stop() {
      wanted = '';
      loading = false;
      if (speaker.isPlaying) speaker.stop();
    },
    setLevel(v: number) {
      level = v;
      speaker.setVolume(v);
    },
  };
}
