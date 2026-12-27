let context: AudioContext | undefined;
export function clickSound() {
  if (typeof AudioContext === 'undefined') return;
  try {
    context ??= new AudioContext();
    if (context.state === 'suspended') void context.resume().catch(() => {});
    const osc = context.createOscillator(),
      gain = context.createGain(),
      now = context.currentTime;
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(210, now + 0.06);
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
    osc.connect(gain).connect(context.destination);
    osc.start();
    osc.stop(now + 0.08);
  } catch {
    /* Setup remains usable without audio output. */
  }
}
