// All sound is synthesised with WebAudio at play time — no audio files.
// The context opens on the first user gesture, as browsers require.

export function createSoundBank() {
  let context = null;
  let master = null;
  let thrustTimer = 0;
  let unlocked = false;

  function ensureContext() {
    if (!unlocked) return null;
    if (context) {
      if (context.state === 'suspended' && navigator.userActivation && navigator.userActivation.isActive) {
        context.resume();
      }
      return context;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    context = new AudioCtor();
    master = context.createGain();
    master.gain.value = 0.16;
    master.connect(context.destination);
    return context;
  }

  function tone(freqFrom, freqTo, seconds, type, volume, delay = 0) {
    const ctx = ensureContext();
    if (!ctx) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), start + seconds);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    osc.connect(gain).connect(master);
    osc.start(start);
    osc.stop(start + seconds + 0.05);
  }

  return {
    unlock() {
      unlocked = true;
      ensureContext();
    },
    uiStart() {
      tone(392, 392, 0.09, 'triangle', 0.5);
      tone(587, 587, 0.12, 'triangle', 0.5, 0.07);
    },
    thrustTick(dt) {
      thrustTimer -= dt;
      if (thrustTimer <= 0) {
        thrustTimer = 0.09;
        tone(70 + Math.random() * 30, 45, 0.08, 'sawtooth', 0.12);
      }
    },
    scanTick(progress) {
      tone(620 + progress * 380, 620 + progress * 380, 0.05, 'sine', 0.25);
    },
    discovery() {
      tone(523, 523, 0.12, 'triangle', 0.5);
      tone(659, 659, 0.12, 'triangle', 0.5, 0.09);
      tone(784, 784, 0.2, 'triangle', 0.55, 0.18);
      tone(1046, 1046, 0.3, 'sine', 0.4, 0.27);
    },
    cacheFound() {
      tone(330, 660, 0.16, 'square', 0.22);
      tone(440, 880, 0.2, 'square', 0.18, 0.1);
    },
    hullWarning() {
      tone(196, 185, 0.16, 'square', 0.3);
    },
    gameOver(win) {
      if (win) {
        tone(523, 523, 0.16, 'triangle', 0.5);
        tone(659, 659, 0.16, 'triangle', 0.5, 0.13);
        tone(784, 784, 0.34, 'triangle', 0.55, 0.26);
      } else {
        tone(392, 392, 0.2, 'triangle', 0.45);
        tone(330, 330, 0.2, 'triangle', 0.45, 0.16);
        tone(262, 196, 0.42, 'triangle', 0.45, 0.32);
      }
    },
  };
}
