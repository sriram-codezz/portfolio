/**
 * Background music engine for Sriram (Shree)'s portfolio.
 * Streams `/assets/audio/bg-music.mp3` in a seamless loop with smooth volume fades.
 * Attempts immediate autoplay on open, and gracefully arms a one-time first-interaction
 * unlock if the browser blocks unmuted autoplay.
 */
const BG_MUSIC_SRC = '/assets/audio/bg-music.mp3';
const TARGET_VOLUME = 0.36;
const FADE_IN_MS = 1200;
const FADE_OUT_MS = 380;

class AmbientAudioEngine {
  private audio: HTMLAudioElement | null = null;
  private isPlaying = false;
  private userDisabled = false;
  private generation = 0;
  private fadeRafId: number | null = null;
  private pauseTimer: number | null = null;
  private removeUnlockListeners: (() => void) | null = null;
  private stateListener: ((playing: boolean) => void) | null = null;

  private ensureAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;
    if (this.audio) return this.audio;

    const audio = new Audio(BG_MUSIC_SRC);
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = 0;
    audio.setAttribute('playsinline', 'true');
    this.audio = audio;
    return audio;
  }

  private clearFade(): void {
    if (this.fadeRafId !== null) {
      window.cancelAnimationFrame(this.fadeRafId);
      this.fadeRafId = null;
    }
    if (this.pauseTimer !== null) {
      window.clearTimeout(this.pauseTimer);
      this.pauseTimer = null;
    }
  }

  private fadeTo(target: number, durationMs: number, onComplete?: () => void): void {
    const audio = this.audio;
    if (!audio) return;
    this.clearFade();

    const startVol = audio.volume;
    const clampedTarget = Math.max(0, Math.min(1, target));
    const startTime = performance.now();

    const step = (now: number) => {
      if (this.audio !== audio) return;
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      audio.volume = Math.max(0, Math.min(1, startVol + (clampedTarget - startVol) * eased));

      if (t < 1) {
        this.fadeRafId = window.requestAnimationFrame(step);
      } else {
        this.fadeRafId = null;
        onComplete?.();
      }
    };

    this.fadeRafId = window.requestAnimationFrame(step);
  }

  private detachUnlockListeners(): void {
    if (this.removeUnlockListeners) {
      this.removeUnlockListeners();
      this.removeUnlockListeners = null;
    }
  }

  private notifyState(playing: boolean): void {
    this.isPlaying = playing;
    this.stateListener?.(playing);
  }

  private async tryPlay(fadeInMs = FADE_IN_MS, gen = this.generation): Promise<boolean> {
    const audio = this.ensureAudio();
    if (!audio) return false;

    this.clearFade();
    try {
      await audio.play();
      if (gen !== this.generation || this.userDisabled || this.audio !== audio) {
        audio.pause();
        return false;
      }
      this.detachUnlockListeners();
      this.notifyState(true);
      this.fadeTo(TARGET_VOLUME, fadeInMs);
      return true;
    } catch {
      return false;
    }
  }

  private armUnlockListeners(gen: number): void {
    if (typeof window === 'undefined' || this.removeUnlockListeners || this.userDisabled) return;

    const events: Array<keyof WindowEventMap> = ['pointerdown', 'click', 'touchend', 'keydown'];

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

      void this.tryPlay(900, gen);
    };

    events.forEach((evt) => {
      window.addEventListener(evt, onFirstGesture, { passive: true });
    });

    this.removeUnlockListeners = () => {
      events.forEach((evt) => {
        window.removeEventListener(evt, onFirstGesture);
      });
    };
  }

  /**
   * Attempts immediate autoplay when the site opens.
   * If blocked by browser autoplay policy, plays smoothly on the first user gesture.
   */
  public startAutoplay(onStateChange?: (playing: boolean) => void): void {
    if (onStateChange) this.stateListener = onStateChange;
    if (this.userDisabled || this.isPlaying) return;

    const gen = this.generation;
    void this.tryPlay(FADE_IN_MS, gen).then((started) => {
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
      const started = await this.tryPlay(800, gen);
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
      this.fadeTo(0, FADE_OUT_MS, () => {
        if (!this.isPlaying && this.audio === audio) {
          audio.pause();
        }
      });
      // Safety fallback pause if RAF is throttled in a background tab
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
