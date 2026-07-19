export type WorldTime = "day" | "night";
export type UiSound =
  | "hover"
  | "open"
  | "unroll"
  | "page"
  | "write"
  | "save"
  | "time"
  | "theme"
  | "bell";

const ROOT = "/assets/themes/magic-academy/audio";

const AMBIENT = {
  day: `${ROOT}/ambient-day-birds.mp3`,
  night: `${ROOT}/ambient-night-owl.mp3`,
  wind: `${ROOT}/wind-loop.mp3`,
  rain: `${ROOT}/rain-loop.mp3`,
  fire: `${ROOT}/fireplace-wind.mp3`,
} as const;

const UI: Record<UiSound, string> = {
  hover: `${ROOT}/ui-hover.mp3`,
  open: `${ROOT}/ui-open.mp3`,
  unroll: `${ROOT}/parchment-unroll.mp3`,
  page: `${ROOT}/page-turn.mp3`,
  write: `${ROOT}/quill-writing.mp3`,
  save: `${ROOT}/wax-seal-save.mp3`,
  time: `${ROOT}/day-night-toggle.mp3`,
  theme: `${ROOT}/theme-switch.mp3`,
  bell: `${ROOT}/distant-bells.mp3`,
};

class SoundscapeManager {
  private context: AudioContext | null = null;
  private enabled = false;
  private volume = 0.34;
  private worldTime: WorldTime = "day";
  private workspaceOpen = false;
  private ambient = new Map<string, HTMLAudioElement>();
  private uiPool = new Map<UiSound, HTMLAudioElement[]>();
  private fadeFrame: number | null = null;
  private lastVolumeSync = 0;
  private volumeSyncTimer: number | null = null;

  constructor() {
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", this.handleVisibility);
    }
  }

  private handleVisibility = () => {
    if (document.hidden) {
      this.ambient.forEach((audio) => audio.pause());
      return;
    }
    if (this.enabled) void this.syncAmbient(450);
  };

  private getAmbient(source: string) {
    let audio = this.ambient.get(source);
    if (!audio && typeof Audio !== "undefined") {
      audio = new Audio(source);
      audio.loop = true;
      audio.preload = "metadata";
      audio.volume = 0;
      this.ambient.set(source, audio);
    }
    return audio ?? null;
  }

  private targets() {
    return new Map<string, number>([
      [AMBIENT[this.worldTime], 0.72],
      [this.worldTime === "day" ? AMBIENT.wind : AMBIENT.rain, this.worldTime === "day" ? 0.22 : 0.15],
      [AMBIENT.fire, this.workspaceOpen ? 0.24 : 0],
    ]);
  }

  private async syncAmbient(duration = 1100) {
    if (typeof document === "undefined") return;
    if (this.enabled) {
      Object.values(AMBIENT).forEach((source) => this.getAmbient(source));
    } else if (this.ambient.size === 0) {
      // Sound is off and nothing was ever created: no audio objects, no rAF.
      return;
    }
    const targets = this.targets();
    if (!this.enabled || document.hidden) {
      targets.clear();
    }

    const start = performance.now();
    const starts = new Map<string, number>();
    this.ambient.forEach((audio, source) => {
      starts.set(source, audio.volume);
      if ((targets.get(source) ?? 0) > 0 && audio.paused) void audio.play().catch(() => undefined);
    });

    if (this.fadeFrame) cancelAnimationFrame(this.fadeFrame);
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = t * t * (3 - 2 * t);
      this.ambient.forEach((audio, source) => {
        const from = starts.get(source) ?? 0;
        const to = (targets.get(source) ?? 0) * this.volume;
        audio.volume = Math.max(0, Math.min(1, from + (to - from) * eased));
        if (t === 1 && to === 0) audio.pause();
      });
      if (t < 1) this.fadeFrame = requestAnimationFrame(tick);
      else this.fadeFrame = null;
    };
    this.fadeFrame = requestAnimationFrame(tick);
  }

  async setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (enabled && typeof window !== "undefined") {
      const AudioContextClass = window.AudioContext ?? (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioContextClass) {
        this.context ??= new AudioContextClass();
        if (this.context.state === "suspended") await this.context.resume().catch(() => undefined);
      }
    }
    await this.syncAmbient(enabled ? 900 : 350);
  }

  setWorldTime(time: WorldTime) {
    this.worldTime = time;
    if (this.enabled) void this.syncAmbient(1200);
  }

  setWorkspaceOpen(open: boolean) {
    this.workspaceOpen = open;
    if (this.enabled) void this.syncAmbient(850);
  }

  setVolume(volume: number) {
    this.volume = Math.max(0, Math.min(1, volume));
    if (!this.enabled) return;
    // Throttle slider drags; a trailing call lands the final value.
    const now = performance.now();
    const elapsed = now - this.lastVolumeSync;
    if (elapsed >= 80) {
      this.lastVolumeSync = now;
      void this.syncAmbient(180);
    } else if (this.volumeSyncTimer === null) {
      this.volumeSyncTimer = window.setTimeout(() => {
        this.volumeSyncTimer = null;
        this.lastVolumeSync = performance.now();
        void this.syncAmbient(180);
      }, 80 - elapsed);
    }
  }

  playUi(name: UiSound, gain = 1) {
    if (!this.enabled || typeof Audio === "undefined") return;
    const pool = this.uiPool.get(name) ?? [];
    let audio = pool.find((item) => item.paused || item.ended);
    if (!audio && pool.length < 4) {
      audio = new Audio(UI[name]);
      audio.preload = "auto";
      pool.push(audio);
      this.uiPool.set(name, pool);
    }
    if (!audio) audio = pool[0];
    audio.currentTime = 0;
    audio.volume = Math.max(0, Math.min(1, this.volume * gain));
    void audio.play().catch(() => undefined);
  }
}

export const soundscapeManager = new SoundscapeManager();
