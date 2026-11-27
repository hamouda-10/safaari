// Subtle Web Audio API Desert Wind & Warm Campfire Ambient Synth
// Activated exclusively on user click of the sound equalizer toggle

class AmbientDesertAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private isPlaying = false;

  toggle(): boolean {
    if (this.isPlaying) {
      this.stop();
      return false;
    } else {
      this.start();
      return true;
    }
  }

  start() {
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        this.ctx = new AudioCtx();

        // Warm filtered pink/brown noise for soft desert wind
        const bufferSize = this.ctx.sampleRate * 3;
        const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        let lastOut = 0.0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          output[i] = (lastOut + 0.02 * white) / 1.02;
          lastOut = output[i];
          output[i] *= 2.4;
        }

        const noise = this.ctx.createBufferSource();
        noise.buffer = noiseBuffer;
        noise.loop = true;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 260;
        filter.Q.value = 0.8;

        // Subtle warm harmonic drone (D2 + A2)
        const osc1 = this.ctx.createOscillator();
        osc1.type = 'sine';
        osc1.frequency.value = 73.42;

        const osc2 = this.ctx.createOscillator();
        osc2.type = 'triangle';
        osc2.frequency.value = 110.0;

        const droneGain = this.ctx.createGain();
        droneGain.gain.value = 0.025;

        const windGain = this.ctx.createGain();
        windGain.gain.value = 0.08;

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(0.0001, this.ctx.currentTime);

        noise.connect(filter);
        filter.connect(windGain);
        windGain.connect(this.masterGain);

        osc1.connect(droneGain);
        osc2.connect(droneGain);
        droneGain.connect(this.masterGain);

        this.masterGain.connect(this.ctx.destination);

        noise.start();
        osc1.start();
        osc2.start();
      }

      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }

      if (this.masterGain && this.ctx) {
        this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
        this.masterGain.gain.linearRampToValueAtTime(0.55, this.ctx.currentTime + 0.6);
      }

      this.isPlaying = true;
    } catch {
      this.isPlaying = false;
    }
  }

  stop() {
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.masterGain.gain.linearRampToValueAtTime(0.0001, this.ctx.currentTime + 0.35);
    }
    this.isPlaying = false;
  }
}

export const ambientAudio = new AmbientDesertAudio();
