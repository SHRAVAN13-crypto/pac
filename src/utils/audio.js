// Web Audio API beep engine (no external audio assets required).

let audioCtx = null;
let beepIntervalId = null;

function ensureContext() {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!audioCtx) {
    audioCtx = new AudioCtx();
  }
  return audioCtx;
}

function playTone(freq, startOffset, duration, gainPeak = 0.22) {
  const ctx = ensureContext();
  if (!ctx || ctx.state !== 'running') return false;

  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.03);
  return true;
}

export async function unlockSound() {
  const ctx = ensureContext();
  if (!ctx) return false;
  if (ctx.state === 'suspended') {
    await ctx.resume();
  }
  // Play a gentle confirmation chime so the user knows sound works.
  playTone(660, 0, 0.11, 0.14);
  playTone(880, 0.12, 0.14, 0.14);
  return ctx.state === 'running';
}

export function playAlertBeepOnce() {
  const ok1 = playTone(880, 0, 0.16, 0.26);
  const ok2 = playTone(660, 0.2, 0.22, 0.26);
  return ok1 && ok2;
}

export function startBeepLoop(onTick) {
  stopBeepLoop();
  // Fire immediately once, then repeat every 1.4 seconds.
  const played = playAlertBeepOnce();
  if (onTick) onTick(played);
  beepIntervalId = window.setInterval(() => {
    const ok = playAlertBeepOnce();
    if (onTick) onTick(ok);
  }, 1400);
}

export function stopBeepLoop() {
  if (beepIntervalId !== null) {
    window.clearInterval(beepIntervalId);
    beepIntervalId = null;
  }
}

export function isSoundUnlocked() {
  return Boolean(audioCtx && audioCtx.state === 'running');
}
