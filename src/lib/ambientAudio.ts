// Pure browser Web Audio API ambient noise mixer — zero external audio URLs.

export type AmbientChannel = 'rain' | 'brown' | 'white' | 'cafe';

interface ChannelNodes {
  source: AudioBufferSourceNode;
  gain: GainNode;
}

class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private nodes: Partial<Record<AmbientChannel, ChannelNodes>> = {};
  private volumes: Record<AmbientChannel, number> = {
    rain: 0,
    brown: 0,
    white: 0,
    cafe: 0,
  };

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private createBuffer(ctx: AudioContext, type: AmbientChannel): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * 4;
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    if (type === 'white') {
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.25;
      }
    } else if (type === 'brown') {
      let lastOut = 0.0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = data[i];
        data[i] *= 1.8;
      }
    } else if (type === 'rain') {
      // Soft pink-ish rain texture with gentle micro-drops
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.04;
        b6 = white * 0.115926;
        const drop = Math.random() > 0.9994 ? (Math.random() * 2 - 1) * 0.18 : 0;
        data[i] = pink + drop;
      }
    } else {
      // Warm muffled cafe murmur simulation (modulated low-pass brown/pink blend)
      let last = 0;
      for (let i = 0; i < length; i++) {
        const t = i / sampleRate;
        const mod = 0.55 + 0.25 * Math.sin(t * Math.PI * 0.5) + 0.2 * Math.sin(t * Math.PI * 1.7 + 1.2);
        const white = Math.random() * 2 - 1;
        last = (last + 0.05 * white) / 1.05;
        data[i] = last * 1.35 * mod;
      }
    }

    return buffer;
  }

  public setVolume(channel: AmbientChannel, value: number) {
    const clamped = Math.max(0, Math.min(1, value));
    this.volumes[channel] = clamped;

    if (clamped <= 0.001) {
      const existing = this.nodes[channel];
      if (existing && this.ctx) {
        existing.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
      }
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx) return;

    if (!this.nodes[channel]) {
      const source = ctx.createBufferSource();
      source.buffer = this.createBuffer(ctx, channel);
      source.loop = true;

      const filter = ctx.createBiquadFilter();
      if (channel === 'rain') {
        filter.type = 'lowpass';
        filter.frequency.value = 1800;
      } else if (channel === 'brown') {
        filter.type = 'lowpass';
        filter.frequency.value = 420;
      } else if (channel === 'cafe') {
        filter.type = 'bandpass';
        filter.frequency.value = 580;
        filter.Q.value = 0.65;
      } else {
        filter.type = 'lowpass';
        filter.frequency.value = 3200;
      }

      const gain = ctx.createGain();
      gain.gain.value = 0;

      source.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      source.start();

      this.nodes[channel] = { source, gain };
    }

    const targetGain = clamped * (channel === 'white' ? 0.35 : 0.65);
    this.nodes[channel]!.gain.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.08);
  }

  public stopAll() {
    (Object.keys(this.volumes) as AmbientChannel[]).forEach((ch) => {
      this.setVolume(ch, 0);
    });
  }

  public playGentleBell() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(528, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(396, ctx.currentTime + 0.9);
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.12, ctx.currentTime + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.2);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 1.25);
  }
}

export const ambientEngine = new AmbientAudioEngine();
