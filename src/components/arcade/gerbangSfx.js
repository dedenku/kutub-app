/**
 * Audio efek prosedural Web Audio API untuk game Gerbang I'rab.
 * Tidak memerlukan file audio eksternal dan aman jika AudioContext tidak tersedia.
 */

let sharedAudioCtx = null;

function playTone(freq, type, dur, vol = 0.09, delay = 0, isMuted = false) {
  if (isMuted || typeof window === 'undefined') return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!sharedAudioCtx) sharedAudioCtx = new AC();
    if (sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume().catch(() => {});
    }
    const now = sharedAudioCtx.currentTime;
    const osc = sharedAudioCtx.createOscillator();
    const g = sharedAudioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now + delay);
    g.gain.setValueAtTime(0.001, now + delay);
    g.gain.exponentialRampToValueAtTime(vol, now + delay + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, now + delay + dur);
    osc.connect(g);
    g.connect(sharedAudioCtx.destination);
    osc.start(now + delay);
    osc.stop(now + delay + dur + 0.04);
  } catch {
    // Abaikan jika audio diblokir browser
  }
}

export const sfxMove = (isMuted = false) => playTone(320, 'sine', 0.07, 0.05, 0, isMuted);

export const sfxOk = (isMuted = false) => {
  playTone(523.25, 'sine', 0.14, 0.1, 0, isMuted);
  playTone(659.25, 'sine', 0.18, 0.1, 0.07, isMuted);
  playTone(783.99, 'triangle', 0.28, 0.09, 0.14, isMuted);
};

export const sfxBad = (isMuted = false) => {
  playTone(210, 'sawtooth', 0.2, 0.07, 0, isMuted);
  playTone(165, 'sawtooth', 0.28, 0.07, 0.11, isMuted);
};

export const sfxPhase = (isMuted = false) => {
  playTone(440, 'triangle', 0.2, 0.08, 0, isMuted);
  playTone(554.37, 'triangle', 0.3, 0.08, 0.12, isMuted);
};
