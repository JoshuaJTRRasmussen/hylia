const MUSIC_VOLUME = 0.5;
const SFX_VOLUME = 0.5;
const FADE_DURATION = 2000; // 2 seconds fade in

export class AudioManager {
  private audioContext: AudioContext | null = null;
  private gainNode: GainNode | null = null;
  private sfxGainNode: GainNode | null = null;
  private musicSource: AudioBufferSourceNode | null = null;
  private musicBuffer: AudioBuffer | null = null;
  private chopBuffer: AudioBuffer | null = null;
  private isPlaying = false;
  private musicStarted = false;

  constructor() {
    // Audio context will be created on first user interaction
  }

  /**
   * Initialize audio context (must be called after user interaction)
   */
  private initAudioContext(): void {
    if (this.audioContext) return;

    this.audioContext = new AudioContext();

    // Music gain node
    this.gainNode = this.audioContext.createGain();
    this.gainNode.connect(this.audioContext.destination);
    this.gainNode.gain.value = 0; // Start silent for fade in

    // SFX gain node
    this.sfxGainNode = this.audioContext.createGain();
    this.sfxGainNode.connect(this.audioContext.destination);
    this.sfxGainNode.gain.value = SFX_VOLUME;

    // Generate sound effects
    this.generateChopSound();
  }

  /**
   * Generate procedural wood chopping sound
   */
  private generateChopSound(): void {
    if (!this.audioContext) return;

    const sampleRate = this.audioContext.sampleRate;
    const duration = 0.15; // Short, punchy sound
    const bufferSize = Math.floor(sampleRate * duration);
    this.chopBuffer = this.audioContext.createBuffer(1, bufferSize, sampleRate);

    const channel = this.chopBuffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      const t = i / sampleRate;
      const progress = i / bufferSize;

      // Sharp attack, quick decay envelope
      const envelope = Math.exp(-progress * 15) * (1 - Math.exp(-progress * 200));

      // Mix of noise and low frequency thump
      const noise = (Math.random() * 2 - 1) * 0.6;
      const thump = Math.sin(2 * Math.PI * 80 * t) * Math.exp(-progress * 20);
      const crack = Math.sin(2 * Math.PI * 400 * t) * Math.exp(-progress * 40) * 0.3;

      // Combine components
      channel[i] = envelope * (noise * 0.4 + thump * 0.8 + crack);
    }
  }

  /**
   * Play the chopping sound effect
   */
  playChopSound(): void {
    this.initAudioContext();
    if (!this.audioContext || !this.sfxGainNode || !this.chopBuffer) return;

    // Resume context if suspended
    if (this.audioContext.state === 'suspended') {
      this.audioContext.resume();
    }

    // Create a new source for each play (sources are single-use)
    const source = this.audioContext.createBufferSource();
    source.buffer = this.chopBuffer;
    source.connect(this.sfxGainNode);

    // Add slight pitch variation for variety
    source.playbackRate.value = 0.9 + Math.random() * 0.2;

    source.start();
  }

  /**
   * Load music from a URL
   */
  async loadMusic(url: string): Promise<void> {
    try {
      const response = await fetch(url);
      const arrayBuffer = await response.arrayBuffer();

      this.initAudioContext();
      if (!this.audioContext) return;

      this.musicBuffer = await this.audioContext.decodeAudioData(arrayBuffer);
      console.log('Music loaded successfully');
    } catch (error) {
      console.warn('Failed to load music:', error);
      // Fall back to procedural music
      this.generateProceduralMusic();
    }
  }

  /**
   * Generate simple procedural ambient music using Web Audio API
   */
  private generateProceduralMusic(): void {
    this.initAudioContext();
    if (!this.audioContext) return;

    // Create a longer buffer for ambient music (30 seconds, will loop)
    const sampleRate = this.audioContext.sampleRate;
    const duration = 30;
    const bufferSize = sampleRate * duration;
    this.musicBuffer = this.audioContext.createBuffer(2, bufferSize, sampleRate);

    // Generate ambient drone with harmonics
    const leftChannel = this.musicBuffer.getChannelData(0);
    const rightChannel = this.musicBuffer.getChannelData(1);

    // Base frequencies for a peaceful forest ambient sound
    const frequencies = [
      { freq: 130.81, amp: 0.25 },  // C3 - root
      { freq: 196.00, amp: 0.20 },  // G3 - fifth
      { freq: 261.63, amp: 0.15 },  // C4 - octave
      { freq: 329.63, amp: 0.12 },  // E4 - major third
      { freq: 392.00, amp: 0.08 },  // G4 - fifth
    ];

    for (let i = 0; i < bufferSize; i++) {
      const t = i / sampleRate;
      let sampleL = 0;
      let sampleR = 0;

      // Layer multiple sine waves with slow modulation
      for (let f = 0; f < frequencies.length; f++) {
        const { freq, amp } = frequencies[f];

        // Slow amplitude modulation for movement (different rates per voice)
        const modFreq = 0.03 + f * 0.015;
        const mod = 0.6 + 0.4 * Math.sin(2 * Math.PI * modFreq * t);

        // Slight detuning for richness
        const detuneL = 1.0 + (f * 0.001);
        const detuneR = 1.0 - (f * 0.001);

        sampleL += amp * mod * Math.sin(2 * Math.PI * freq * detuneL * t);
        sampleR += amp * mod * Math.sin(2 * Math.PI * freq * detuneR * t);
      }

      // Add bird-like chirps occasionally
      const chirpTime = t % 5; // Every 5 seconds
      if (chirpTime < 0.1) {
        const chirpFreq = 1200 + Math.sin(t * 50) * 400;
        const chirpEnv = Math.sin(chirpTime * Math.PI / 0.1) * 0.08;
        const chirp = chirpEnv * Math.sin(2 * Math.PI * chirpFreq * t);
        sampleL += chirp;
        sampleR += chirp * 0.7;
      }

      // Add subtle wind noise
      const noise = (Math.random() * 2 - 1) * 0.03;
      sampleL += noise;
      sampleR += noise * 0.9;

      // Soft limiting
      leftChannel[i] = Math.tanh(sampleL * 1.2);
      rightChannel[i] = Math.tanh(sampleR * 1.2);
    }

    // Apply fade in/out at loop points for seamless looping
    const fadeLength = sampleRate * 2; // 2 second fade
    for (let i = 0; i < fadeLength; i++) {
      const fadeIn = i / fadeLength;
      const fadeOut = 1 - i / fadeLength;

      leftChannel[i] *= fadeIn;
      rightChannel[i] *= fadeIn;

      leftChannel[bufferSize - 1 - i] *= fadeOut;
      rightChannel[bufferSize - 1 - i] *= fadeOut;
    }

    console.log('Procedural ambient music generated');
  }

  /**
   * Start playing background music (call after user interaction)
   */
  startMusic(): void {
    if (this.musicStarted) return;
    this.musicStarted = true;

    this.initAudioContext();

    // Generate procedural music if nothing loaded
    if (!this.musicBuffer) {
      this.generateProceduralMusic();
    }

    this.playMusic();
  }

  private playMusic(): void {
    if (!this.audioContext || !this.gainNode || !this.musicBuffer) return;
    if (this.isPlaying) return;

    // Resume context if suspended (browser autoplay policy)
    if (this.audioContext.state === 'suspended') {
      this.audioContext.resume();
    }

    this.musicSource = this.audioContext.createBufferSource();
    this.musicSource.buffer = this.musicBuffer;
    this.musicSource.loop = true;
    this.musicSource.connect(this.gainNode);
    this.musicSource.start();
    this.isPlaying = true;

    // Fade in
    this.gainNode.gain.setValueAtTime(0, this.audioContext.currentTime);
    this.gainNode.gain.linearRampToValueAtTime(
      MUSIC_VOLUME,
      this.audioContext.currentTime + FADE_DURATION / 1000
    );

    console.log('Background music started');
  }

  /**
   * Stop the music with fade out
   */
  stopMusic(): void {
    if (!this.audioContext || !this.gainNode || !this.musicSource) return;
    if (!this.isPlaying) return;

    // Fade out
    this.gainNode.gain.linearRampToValueAtTime(
      0,
      this.audioContext.currentTime + FADE_DURATION / 1000
    );

    // Stop after fade
    setTimeout(() => {
      if (this.musicSource) {
        this.musicSource.stop();
        this.musicSource = null;
      }
      this.isPlaying = false;
    }, FADE_DURATION);
  }

  /**
   * Set music volume (0-1)
   */
  setVolume(volume: number): void {
    if (!this.gainNode || !this.audioContext) return;
    const clampedVolume = Math.max(0, Math.min(1, volume)) * MUSIC_VOLUME;
    this.gainNode.gain.setValueAtTime(clampedVolume, this.audioContext.currentTime);
  }

  /**
   * Toggle music on/off
   */
  toggleMusic(): void {
    if (this.isPlaying) {
      this.stopMusic();
    } else {
      // Make sure we have audio context and music buffer
      this.initAudioContext();
      if (!this.musicBuffer) {
        this.generateProceduralMusic();
      }
      this.playMusic();
    }
  }

  /**
   * Check if music is currently playing
   */
  get playing(): boolean {
    return this.isPlaying;
  }
}

// Singleton instance
export const audioManager = new AudioManager();
