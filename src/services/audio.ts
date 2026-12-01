/**
 * ScholarFlow AI - Web Audio API Synthesis Engine
 * Offline algorithmic Pink Noise (1/f) & synthesized chimes for Pomodoro and XP rewards.
 */

class ScholarAudioEngine {
  private ctx: AudioContext | null = null;
  private pinkNoiseNode: AudioBufferSourceNode | null = null;
  private pinkNoiseGain: GainNode | null = null;
  private isPinkNoisePlaying = false;
  private noiseVolume = 0.25;

  private initContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  getIsPlaying(): boolean {
    return this.isPinkNoisePlaying;
  }

  startPinkNoise(volume = 0.25): void {
    const ctx = this.initContext();
    if (!ctx || this.isPinkNoisePlaying) return;

    this.noiseVolume = volume;
    const bufferSize = ctx.sampleRate * 5;
    const buffer = ctx.createBuffer(2, bufferSize, ctx.sampleRate);

    for (let channel = 0; channel < 2; channel++) {
      const output = buffer.getChannelData(channel);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;

      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.09;
        b6 = white * 0.115926;
      }
    }

    this.pinkNoiseNode = ctx.createBufferSource();
    this.pinkNoiseNode.buffer = buffer;
    this.pinkNoiseNode.loop = true;

    this.pinkNoiseGain = ctx.createGain();
    this.pinkNoiseGain.gain.setValueAtTime(0.001, ctx.currentTime);
    this.pinkNoiseGain.gain.exponentialRampToValueAtTime(
      Math.max(0.001, this.noiseVolume),
      ctx.currentTime + 1.2
    );

    this.pinkNoiseNode.connect(this.pinkNoiseGain);
    this.pinkNoiseGain.connect(ctx.destination);

    this.pinkNoiseNode.start(0);
    this.isPinkNoisePlaying = true;
  }

  stopPinkNoise(): void {
    if (!this.isPinkNoisePlaying || !this.pinkNoiseGain || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.pinkNoiseGain.gain.setValueAtTime(Math.max(0.001, this.pinkNoiseGain.gain.value), now);
    this.pinkNoiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);

    const nodeToStop = this.pinkNoiseNode;
    this.pinkNoiseNode = null;
    this.isPinkNoisePlaying = false;

    window.setTimeout(() => {
      try {
        if (nodeToStop) {
          nodeToStop.stop();
          nodeToStop.disconnect();
        }
      } catch {
        // Safe discard
      }
    }, 650);
  }

  setPinkNoiseVolume(volume: number): void {
    this.noiseVolume = Math.max(0.01, Math.min(1, volume));
    if (this.pinkNoiseGain && this.isPinkNoisePlaying && this.ctx) {
      this.pinkNoiseGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.pinkNoiseGain.gain.linearRampToValueAtTime(this.noiseVolume, this.ctx.currentTime + 0.1);
    }
  }

  playBell(freq = 528, duration = 2.2): void {
    const ctx = this.initContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    const overtone = ctx.createOscillator();
    const overtoneGain = ctx.createGain();
    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * 2.76, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.28, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    overtoneGain.gain.setValueAtTime(0.001, now);
    overtoneGain.gain.linearRampToValueAtTime(0.08, now + 0.015);
    overtoneGain.gain.exponentialRampToValueAtTime(0.0001, now + duration * 0.4);

    osc.connect(gain);
    overtone.connect(overtoneGain);
    gain.connect(ctx.destination);
    overtoneGain.connect(ctx.destination);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + duration);
    overtone.stop(now + duration);
  }

  playBreakBell(): void {
    this.playBell(432, 1.8);
  }

  playTaskComplete(): void {
    const ctx = this.initContext();
    if (!ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const now = ctx.currentTime;

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const startTime = now + idx * 0.07;

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, startTime);

      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.linearRampToValueAtTime(0.16, startTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.45);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startTime);
      osc.stop(startTime + 0.45);
    });
  }

  playLevelUp(): void {
    const ctx = this.initContext();
    if (!ctx) return;
    const notes = [440, 554.37, 659.25, 880, 1108.73, 1318.51];
    const now = ctx.currentTime;

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const startTime = now + idx * 0.08;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime);

      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.linearRampToValueAtTime(0.2, startTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.6);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startTime);
      osc.stop(startTime + 0.65);
    });
  }
}

export const scholarAudio = new ScholarAudioEngine();
