// Self-contained Web Audio API Tactile Sound Synthesizer (zero external audio files)

class TactileSoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (this.muted) return null;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }

    return this.ctx;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  /**
   * Crisp, dry, muted tactile "thock/pop"
   * 42ms damped sine pitch drop from 360Hz -> 125Hz layered with a soft 6ms 1500Hz transient click.
   */
  public playClick(): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // 1. 42ms damped sine pitch drop (360Hz -> 125Hz)
    const bodyOsc = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    bodyOsc.type = 'sine';
    bodyOsc.frequency.setValueAtTime(360, now);
    bodyOsc.frequency.exponentialRampToValueAtTime(125, now + 0.042);

    bodyGain.gain.setValueAtTime(0.001, now);
    bodyGain.gain.linearRampToValueAtTime(0.14, now + 0.004);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.042);

    bodyOsc.connect(bodyGain);
    bodyGain.connect(ctx.destination);
    bodyOsc.start(now);
    bodyOsc.stop(now + 0.045);

    // 2. Soft 6ms 1500Hz transient click
    const clickOsc = ctx.createOscillator();
    const clickGain = ctx.createGain();
    clickOsc.type = 'triangle';
    clickOsc.frequency.setValueAtTime(1500, now);
    clickOsc.frequency.exponentialRampToValueAtTime(900, now + 0.006);

    clickGain.gain.setValueAtTime(0.045, now);
    clickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.006);

    clickOsc.connect(clickGain);
    clickGain.connect(ctx.destination);
    clickOsc.start(now);
    clickOsc.stop(now + 0.008);
  }

  public playTabSwitch(): void {
    this.playClick();
  }

  /**
   * Subtle, warm two-note harmonic wooden/glass tap (440Hz -> 660Hz, soft exponential decay)
   */
  public playComplete(): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [
      { freq: 440, delay: 0, duration: 0.14, peak: 0.1 },
      { freq: 660, delay: 0.065, duration: 0.22, peak: 0.11 },
    ];

    for (const note of notes) {
      const start = now + note.delay;
      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const gain = ctx.createGain();
      const overtoneGain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(note.freq, start);

      overtone.type = 'sine';
      overtone.frequency.setValueAtTime(note.freq * 2, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(note.peak, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + note.duration);

      overtoneGain.gain.setValueAtTime(0.0001, start);
      overtoneGain.gain.linearRampToValueAtTime(note.peak * 0.18, start + 0.005);
      overtoneGain.gain.exponentialRampToValueAtTime(0.0001, start + note.duration * 0.55);

      osc.connect(gain);
      overtone.connect(overtoneGain);
      gain.connect(ctx.destination);
      overtoneGain.connect(ctx.destination);

      osc.start(start);
      osc.stop(start + note.duration + 0.01);
      overtone.start(start);
      overtone.stop(start + note.duration + 0.01);
    }
  }
}

export const soundEngine = new TactileSoundEngine();
