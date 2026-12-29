const BASE = import.meta.env.BASE_URL || './';

const SPELL_FILES = {
  move: 'lumos',
  capture: 'expelliarmus',
  check: 'protego',
  end: 'wingardium',
  win: 'patronus',
  draw: 'protego',
  loss: 'stupefy',
};

let audioContext = null;

function getContext() {
  if (typeof window === 'undefined') return null;
  if (!audioContext) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    audioContext = new AudioCtx();
  }
  if (audioContext.state === 'suspended') audioContext.resume();
  return audioContext;
}

function tone(frequency, duration, gainValue, type = 'sine', offset = 0) {
  const ctx = getContext();
  if (!ctx) return;
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, ctx.currentTime + offset);
  gain.gain.setValueAtTime(gainValue, ctx.currentTime + offset);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + offset + duration);
  oscillator.connect(gain);
  gain.connect(ctx.destination);
  oscillator.start(ctx.currentTime + offset);
  oscillator.stop(ctx.currentTime + offset + duration);
}

function fallbackSound(kind) {
  if (kind === 'capture' || kind === 'loss') {
    tone(210, 0.09, 0.12, 'triangle');
    tone(150, 0.12, 0.1, 'triangle', 0.04);
  } else if (kind === 'check' || kind === 'draw') {
    tone(520, 0.08, 0.09, 'triangle');
    tone(680, 0.12, 0.1, 'triangle', 0.07);
  } else if (kind === 'win') {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.35, 0.08, 'sine', i * 0.08));
  } else if (kind === 'end') {
    tone(392, 0.15, 0.08, 'sine');
    tone(523.25, 0.25, 0.1, 'sine', 0.12);
  } else {
    tone(587.33, 0.12, 0.08, 'triangle');
    tone(880, 0.18, 0.07, 'sine', 0.05);
  }
}

export function playMoveSound(kind, enabled) {
  if (!enabled) return;
  const spell = SPELL_FILES[kind] || SPELL_FILES.move;
  try {
    if (typeof Audio !== 'undefined') {
      const audio = new Audio(`${BASE}sounds/spells/${spell}.wav`);
      audio.volume = kind === 'win' || kind === 'loss' ? 0.95 : 0.78;
      const played = audio.play();
      if (played && typeof played.catch === 'function') {
        played.catch(() => fallbackSound(kind));
      }
      return;
    }
  } catch {
    // 音频不可用时回落到合成音
  }
  try {
    fallbackSound(kind);
  } catch {
    // 忽略音频异常
  }
}
