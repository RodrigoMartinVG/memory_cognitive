/**
 * Efectos de sonido sintetizados con la Web Audio API (sin archivos). Se crean
 * bajo demanda tras un gesto del usuario (comprobar respuesta), así que el
 * contexto de audio se inicializa sin problemas de autoplay.
 */

let context: AudioContext | null = null;

function audioContext(): AudioContext {
  if (!context) context = new AudioContext();
  return context;
}

function tone(freq: number, durationMs: number, type: OscillatorType, gain: number): void {
  const ac = audioContext();
  const osc = ac.createOscillator();
  const envelope = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  osc.connect(envelope);
  envelope.connect(ac.destination);
  const now = ac.currentTime;
  envelope.gain.setValueAtTime(gain, now);
  envelope.gain.exponentialRampToValueAtTime(0.0001, now + durationMs / 1000);
  osc.start(now);
  osc.stop(now + durationMs / 1000);
}

/** Dos notas ascendentes (acierto). */
export function playCorrect(): void {
  try {
    tone(660, 90, "sine", 0.06);
    setTimeout(() => tone(880, 130, "sine", 0.06), 85);
  } catch {
    // audio no disponible: ignorar
  }
}

/** Un tono grave y corto (error). */
export function playWrong(): void {
  try {
    tone(180, 200, "sawtooth", 0.04);
  } catch {
    // ignorar
  }
}
