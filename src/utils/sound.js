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

export function playMoveSound(kind, enabled) {
  if (!enabled) return;
  try {
    if (kind === 'capture') {
      tone(210, 0.09, 0.12, 'triangle');
      tone(150, 0.12, 0.1, 'triangle', 0.04);
    } else if (kind === 'check') {
      tone(520, 0.08, 0.09, 'triangle');
      tone(680, 0.12, 0.1, 'triangle', 0.07);
    } else if (kind === 'end') {
      tone(392, 0.15, 0.08, 'sine');
      tone(523.25, 0.25, 0.1, 'sine', 0.12);
    } else {
      tone(260, 0.06, 0.09, 'triangle');
    }
  } catch {
    // 浏览器未允许音频时不影响棋局
  }
}
