export class Synth {
  enabled = true;
  ctx: AudioContext | null = null;
  lastMine = 0;
  private readonly lastBenchTone = new Map<string, number>();
  unlock(): void {
    if (!this.ctx) this.ctx = new AudioContext();
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }
  toggle(): boolean {
    this.enabled = !this.enabled;
    if (this.enabled) this.unlock();
    return this.enabled;
  }
  tone(
    frequency: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.05,
    slide = 1,
  ): void {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
    const c = this.ctx,
      t = c.currentTime,
      osc = c.createOscillator(),
      gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, frequency * slide), t + duration);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t);
    osc.stop(t + duration + 0.01);
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
  }
  play(name: string, value: number): void {
    if (name === 'crack' || name === 'crystal' || name === 'deposit') {
      const now = this.ctx?.currentTime ?? 0;
      const previous = this.lastBenchTone.get(name) ?? -100;
      if (now - previous < (name === 'deposit' ? 0.1 : 0.06)) return;
      this.lastBenchTone.set(name, now);
    }
    if (name === 'raid-start') {
      this.tone(330, 0.45, 'triangle', 0.035, 0.7);
      this.tone(494, 0.3, 'sine', 0.025, 0.7);
    } else if (name === 'raid-end') {
      this.tone(220, 0.25, 'sine', 0.02, 0.7);
    } else if (name === 'station-shot' || name === 'harvester-hit' || name === 'station-hit') {
      const now = this.ctx?.currentTime ?? 0;
      const last = this.lastBenchTone.get('defense') ?? -100;
      if (now - last < 0.18) return;
      this.lastBenchTone.set('defense', now);
      this.tone(name === 'station-shot' ? 360 : 140, 0.08, 'triangle', 0.018, 0.65);
    } else if (name === 'load') {
      this.tone(145, 0.12, 'triangle', 0.04, 0.6);
      this.tone(260, 0.08, 'triangle', 0.02, 0.7);
    } else if (name === 'mine') {
      const t = this.ctx?.currentTime ?? 0;
      if (t - this.lastMine < 0.05) return;
      this.lastMine = t;
      this.tone(100 + value * 12, 0.07, 'triangle', 0.035, 0.45);
    } else if (name === 'crack') this.tone(180, 0.06, 'triangle', 0.035, 0.6);
    else if (name === 'crystal') {
      this.tone(440 * Math.pow(2, Math.min(value, 18) / 12), 0.24, 'sine', 0.07, 1.5);
      this.tone(880 * Math.pow(2, Math.min(value, 18) / 12), 0.12, 'sine', 0.02);
    } else if (name === 'deposit') this.tone(1046, 0.09, 'sine', 0.018, 1.2);
    else if (
      name === 'milestone' ||
      name === 'overload' ||
      name === 'resonance' ||
      name === 'complete'
    ) {
      this.tone(130.8, 0.6, 'triangle', 0.07, 4);
      this.tone(523, 0.7, 'sine', 0.04, 2);
    } else if (name === 'upgrade') this.tone(330, 0.16, 'square', 0.015, 2);
  }
}
