/**
 * Background music engine for Sriram (Shree)'s portfolio.
 * Streams `/assets/audio/bg-music.mp3` in a seamless loop at rich audible volume.
 * Pre-buffers immediately at module load, attempts instant autoplay on open,
 * and uses capture-phase first-gesture listeners so any tap/click/key (even inside
 * 3D canvases or modals that stopPropagation) starts playback with zero delay.
 */
const BG_MUSIC_SRC = '/assets/audio/bg-music.mp3';
const TARGET_VOLUME = 0.88;
const FADE_IN_MS = 280;
const FADE_OUT_MS = 320;

class AmbientAudioEngine {
  private audio: HTMLAudioElement | null = null;
  private isPlaying = false;
  private userDisabled = false;
  private generation = 0;
  private fadeTimer: number | null = null;
  private pauseTimer: number | null = null;
  private removeUnlockListeners: (() => void) | null = null;
  private stateListener: ((playing: boolean) => void) | null = null;

  constructor() {
    // Begin fetching & buffering as early as possible on open
    if (typeof window !== 'undefined') {
      this.ensureAudio();
    }
  }

  private ensureAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;
    if (this.audio) return this.audio;

    const audio = new Audio(BG_MUSIC_SRC);
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = TARGET_VOLUME;
    audio.setAttribute('playsinline', 'true');

    audio.addEventListener('playing', () => {
      if (this.audio === audio && !this.userDisabled) {
        this.detachUnlockListeners();
        this.notifyState(true);
      }
    });
    audio.addEventListener('pause', () => {
      if (this.audio === audio && this.isPlaying && this.userDisabled) {
        this.notifyState(false);
      }
    });

    // Kick off eager network buffering immediately
    audio.load();
    this.audio = audio;
    return audio;
  }

  private clearFade(): void {
    if (this.fadeTimer !== null) {
      window.clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
    if (this.pauseTimer !== null) {
      window.clearTimeout(this.pauseTimer);
      this.pauseTimer = null;
    }
  }

  /**
   * Uses a lightweight interval (instead of RAF) so volume ramps reliably even during
   * heavy initial WebGL/shader startup frames and never stalls at volume 0.
   */
  private fadeTo(startVol: number, target: number, durationMs: number, onComplete?: () => void): void {
    const audio = this.audio;
    if (!audio) return;
    this.clearFade();

    const clampedStart = Math.max(0, Math.min(1, startVol));
    const clampedTarget = Math.max(0, Math.min(1, target));
    audio.volume = clampedStart;

    if (durationMs <= 0 || Math.abs(clampedTarget - clampedStart) < 0.01) {
      audio.volume = clampedTarget;
      onComplete?.();
      return;
    }

    const startTime = performance.now();
    this.fadeTimer = window.setInterval(() => {
      if (this.audio !== audio) {
        this.clearFade();
        return;
      }
      const t = Math.min(1, (performance.now() - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - t, 2);
      audio.volume = Math.max(0, Math.min(1, clampedStart + (clampedTarget - clampedStart) * eased));

      if (t >= 1) {
        this.clearFade();
        audio.volume = clampedTarget;
        onComplete?.();
      }
    }, 24);
  }

  private detachUnlockListeners(): void {
    if (this.removeUnlockListeners) {
      this.removeUnlockListeners();
      this.removeUnlockListeners = null;
    }
  }

  private notifyState(playing: boolean): void {
    if (this.isPlaying === playing && this.stateListener) {
      this.stateListener(playing);
      return;
    }
    this.isPlaying = playing;
    this.stateListener?.(playing);
  }

  private startPlayback(fadeIn: boolean, gen = this.generation): Promise<boolean> {
    const audio = this.ensureAudio();
    if (!audio) return Promise.resolve(false);

    this.clearFade();
    // Start audible right away (small crisp ramp from 50% -> 88% to prevent pops)
    audio.muted = false;
    audio.volume = fadeIn ? TARGET_VOLUME * 0.55 : TARGET_VOLUME;

    let playPromise: Promise<void> | undefined;
    try {
      playPromise = audio.play();
    } catch {
      return Promise.resolve(false);
    }

    if (!playPromise) {
      this.detachUnlockListeners();
      this.notifyState(true);
      this.fadeTo(audio.volume, TARGET_VOLUME, fadeIn ? FADE_IN_MS : 0);
      return Promise.resolve(true);
    }

    return playPromise
      .then(() => {
        if (gen !== this.generation || this.userDisabled || this.audio !== audio) {
          audio.pause();
          return false;
        }
        this.detachUnlockListeners();
        this.notifyState(true);
        this.fadeTo(audio.volume, TARGET_VOLUME, fadeIn ? FADE_IN_MS : 0);
        return true;
      })
      .catch(() => false);
  }

  private armUnlockListeners(gen: number): void {
    if (typeof window === 'undefined' || this.removeUnlockListeners || this.userDisabled) return;

    // Capture phase ensures taps/clicks inside 3D canvases or modals that stopPropagation
    // still unlock background music on the very first interaction.
    const events: Array<keyof WindowEventMap> = [
      'pointerdown',
      'touchstart',
      'touchend',
      'click',
      'keydown',
    ];

    const onFirstGesture = (event: Event) => {
      if (gen !== this.generation || this.userDisabled || this.isPlaying) {
        this.detachUnlockListeners();
        return;
      }

      // Let explicit Sound toggle buttons manage their own state without racing
      const target = event.target as HTMLElement | null;
      if (target?.closest?.('[data-sound-toggle="true"]')) {
        return;
      }

      void this.startPlayback(true, gen);
    };

    events.forEach((evt) => {
      window.addEventListener(evt, onFirstGesture, { capture: true, passive: true });
    });

    this.removeUnlockListeners = () => {
      events.forEach((evt) => {
        window.removeEventListener(evt, onFirstGesture, { capture: true });
      });
    };
  }

  /**
   * Synchronously kicks playback from an explicit user interaction (e.g., Preloader tap).
   */
  public unlockNow(): void {
    if (this.userDisabled || this.isPlaying) return;
    void this.startPlayback(false, this.generation);
  }

  /**
   * Attempts immediate autoplay when the site opens.
   * If blocked by browser autoplay policy, plays immediately on the first gesture anywhere.
   */
  public startAutoplay(onStateChange?: (playing: boolean) => void): void {
    if (onStateChange) this.stateListener = onStateChange;
    if (this.userDisabled || this.isPlaying) return;

    const gen = this.generation;
    void this.startPlayback(false, gen).then((started) => {
      if (gen === this.generation && !started && !this.userDisabled) {
        this.armUnlockListeners(gen);
      }
    });
  }

  public async setEnabled(enabled: boolean): Promise<boolean> {
    if (enabled) {
      this.userDisabled = false;
      this.detachUnlockListeners();
      const gen = this.generation;
      const started = await this.startPlayback(true, gen);
      if (gen !== this.generation) return false;
      if (!started) {
        this.armUnlockListeners(gen);
        this.notifyState(false);
        return false;
      }
      return true;
    }

    this.userDisabled = true;
    this.detachUnlockListeners();
    const audio = this.audio;
    this.notifyState(false);

    if (audio) {
      this.fadeTo(audio.volume, 0, FADE_OUT_MS, () => {
        if (!this.isPlaying && this.audio === audio) {
          audio.pause();
        }
      });
      this.pauseTimer = window.setTimeout(() => {
        if (!this.isPlaying && this.audio === audio) {
          audio.pause();
          audio.volume = 0;
        }
      }, FADE_OUT_MS + 120);
    }

    return false;
  }

  // Kept as a clean no-op so synthetic tones never clash with the background music track
  public playChime(_freq?: number): void {
    // Intentionally silent
  }

  public dispose(): void {
    this.generation += 1;
    this.detachUnlockListeners();
    this.clearFade();
    this.stateListener = null;

    if (this.audio) {
      this.audio.pause();
      this.audio.src = '';
      this.audio.load();
      this.audio = null;
    }

    this.isPlaying = false;
    this.userDisabled = false;
  }
}

export const ambientAudio = new AmbientAudioEngine();
