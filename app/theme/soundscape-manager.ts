class SoundscapeManager {
  private audio: HTMLAudioElement | null = null;
  private source: string | null = null;
  private enabled = false;
  private volume = 0.35;

  constructor() {
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", this.handleVisibility);
    }
  }

  private handleVisibility = () => {
    if (!this.audio) return;
    if (document.hidden) void this.audio.pause();
    else if (this.enabled && this.source) void this.audio.play().catch(() => undefined);
  };

  setSource(source: string | null) {
    if (this.source === source) return;
    this.audio?.pause();
    this.audio = null;
    this.source = source;
    if (source && typeof Audio !== "undefined") {
      this.audio = new Audio(source);
      this.audio.loop = true;
      this.audio.preload = "none";
      this.audio.volume = this.volume;
    }
  }

  setVolume(volume: number) {
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.audio) this.audio.volume = this.volume;
  }

  async setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (!this.audio || !this.source) return;
    if (enabled) await this.audio.play().catch(() => undefined);
    else this.audio.pause();
  }
}

export const soundscapeManager = new SoundscapeManager();
