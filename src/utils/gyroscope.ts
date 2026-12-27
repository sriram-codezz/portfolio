/**
 * Shared mobile gyroscope / device-orientation controller for Sriram (Shree)'s portfolio.
 * Stores normalized tilt in mutable fields for 60fps ref-driven parallax with zero React re-renders.
 *
 * - Android / Chrome / Firefox: auto-starts when a touch device emits real orientation events.
 * - iOS 13+ Safari: reports 'needs-permission' until triggered by a user tap on the Gyro button.
 * - Desktop / reduced-motion: stays inactive so mouse parallax & accessibility remain untouched.
 */
export type GyroStatus =
  | 'unsupported'
  | 'needs-permission'
  | 'active'
  | 'paused'
  | 'denied'
  | 'waiting';

interface DeviceOrientationEventWithPermission extends DeviceOrientationEvent {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

type StatusListener = (status: GyroStatus) => void;

const MAX_GAMMA_DEG = 26;
const MAX_BETA_DEG = 24;
const DEFAULT_REST_BETA_DEG = 42;

function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

function getScreenAngle(): number {
  if (typeof window === 'undefined') return 0;
  const angle = window.screen?.orientation?.angle;
  if (typeof angle === 'number' && Number.isFinite(angle)) return angle;
  const legacy = (window as unknown as { orientation?: number }).orientation;
  return typeof legacy === 'number' && Number.isFinite(legacy) ? legacy : 0;
}

function needsIOSPermission(): boolean {
  if (typeof window === 'undefined' || typeof DeviceOrientationEvent === 'undefined') return false;
  const ctor = DeviceOrientationEvent as unknown as DeviceOrientationEventWithPermission;
  return typeof ctor.requestPermission === 'function';
}

function isLikelyMobileOrTouch(): boolean {
  if (typeof window === 'undefined') return false;
  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const hasTouch = (navigator.maxTouchPoints ?? 0) > 0;
  return coarse || hasTouch;
}

class GyroscopeController {
  /** Normalized horizontal tilt in [-1, 1] (left negative, right positive). */
  public x = 0;
  /** Normalized vertical tilt in [-1, 1] (up negative, down positive). */
  public y = 0;

  private rawTargetX = 0;
  private rawTargetY = 0;
  private neutralBeta: number | null = null;
  private neutralGamma: number | null = null;
  private hasReading = false;
  private listening = false;
  private userPaused = false;
  private status: GyroStatus = 'unsupported';
  private listeners = new Set<StatusListener>();
  private lastSampleTime = 0;
  private rafId: number | null = null;

  public getStatus(): GyroStatus {
    return this.status;
  }

  public isActive(): boolean {
    return this.status === 'active' && this.hasReading;
  }

  public subscribe(listener: StatusListener): () => void {
    this.listeners.add(listener);
    listener(this.status);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private setStatus(next: GyroStatus): void {
    if (this.status === next) return;
    this.status = next;
    this.listeners.forEach((fn) => fn(next));
  }

  /**
   * Re-centers neutral resting tilt to the device's current orientation on the next event.
   */
  public recalibrate(): void {
    this.neutralBeta = null;
    this.neutralGamma = null;
  }

  private handleOrientation = (event: DeviceOrientationEvent): void => {
    if (this.userPaused) return;
    if (event.beta === null && event.gamma === null) return;

    const rawBeta = event.beta ?? DEFAULT_REST_BETA_DEG;
    const rawGamma = event.gamma ?? 0;

    if (!this.hasReading) {
      this.hasReading = true;
      this.setStatus('active');
    }

    if (this.neutralBeta === null || this.neutralGamma === null) {
      this.neutralBeta = rawBeta;
      this.neutralGamma = rawGamma;
    }

    // Drift neutral point very gently toward prolonged tilted holds so parallax always stays centered
    const driftAlpha = 0.0028;
    this.neutralBeta += (rawBeta - this.neutralBeta) * driftAlpha;
    this.neutralGamma += (rawGamma - this.neutralGamma) * driftAlpha;

    let dBeta = rawBeta - this.neutralBeta;
    let dGamma = rawGamma - this.neutralGamma;

    // Handle screen rotation (portrait vs landscape)
    const angle = ((getScreenAngle() % 360) + 360) % 360;
    let tiltX = dGamma;
    let tiltY = dBeta;

    if (angle === 90) {
      tiltX = dBeta;
      tiltY = -dGamma;
    } else if (angle === 270) {
      tiltX = -dBeta;
      tiltY = dGamma;
    } else if (angle === 180) {
      tiltX = -dGamma;
      tiltY = -dBeta;
    }

    this.rawTargetX = clamp(tiltX / MAX_GAMMA_DEG, -1, 1);
    this.rawTargetY = clamp(tiltY / MAX_BETA_DEG, -1, 1);
    this.lastSampleTime = performance.now();
  };

  private handleOrientationChange = (): void => {
    this.recalibrate();
  };

  private startSmoothingLoop(): void {
    if (this.rafId !== null || typeof window === 'undefined') return;

    let lastNow = performance.now();
    const tick = (now: number) => {
      if (!this.listening || this.userPaused) {
        this.rafId = null;
        return;
      }

      const dt = Math.min(Math.max((now - lastNow) / 1000, 0.001), 0.033);
      lastNow = now;

      // Softly return to center if sensor goes quiet
      const targetX = now - this.lastSampleTime > 1200 ? 0 : this.rawTargetX;
      const targetY = now - this.lastSampleTime > 1200 ? 0 : this.rawTargetY;

      const lerp = 1 - Math.exp(-8.5 * dt);
      this.x += (targetX - this.x) * lerp;
      this.y += (targetY - this.y) * lerp;

      this.rafId = window.requestAnimationFrame(tick);
    };

    this.rafId = window.requestAnimationFrame(tick);
  }

  private stopSmoothingLoop(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private attachListeners(): void {
    if (this.listening || typeof window === 'undefined') return;
    window.addEventListener('deviceorientation', this.handleOrientation, true);
    window.addEventListener('orientationchange', this.handleOrientationChange, { passive: true });
    this.listening = true;
    this.startSmoothingLoop();
  }

  private detachListeners(): void {
    if (!this.listening || typeof window === 'undefined') return;
    window.removeEventListener('deviceorientation', this.handleOrientation, true);
    window.removeEventListener('orientationchange', this.handleOrientationChange);
    this.listening = false;
    this.stopSmoothingLoop();
  }

  /**
   * Initializes gyroscope tracking on mobile/touch devices while respecting reduced motion
   * and iOS 13+ explicit permission requirements.
   */
  public init(): void {
    if (typeof window === 'undefined') return;

    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (prefersReduced || typeof DeviceOrientationEvent === 'undefined' || !isLikelyMobileOrTouch()) {
      this.setStatus('unsupported');
      return;
    }

    if (this.userPaused) {
      this.setStatus('paused');
      return;
    }

    if (needsIOSPermission()) {
      this.setStatus('needs-permission');
      return;
    }

    this.setStatus('waiting');
    this.attachListeners();
  }

  /**
   * Requests iOS 13+ DeviceOrientation permission (must be called inside a user click/tap handler).
   */
  public async requestPermission(): Promise<boolean> {
    if (typeof window === 'undefined' || typeof DeviceOrientationEvent === 'undefined') {
      this.setStatus('unsupported');
      return false;
    }

    const ctor = DeviceOrientationEvent as unknown as DeviceOrientationEventWithPermission;
    if (typeof ctor.requestPermission === 'function') {
      try {
        const result = await ctor.requestPermission();
        if (result === 'granted') {
          this.userPaused = false;
          this.recalibrate();
          this.setStatus('waiting');
          this.attachListeners();
          return true;
        }
        this.setStatus('denied');
        return false;
      } catch {
        this.setStatus('denied');
        return false;
      }
    }

    this.userPaused = false;
    this.recalibrate();
    this.setStatus('waiting');
    this.attachListeners();
    return true;
  }

  public async toggle(): Promise<void> {
    if (this.status === 'needs-permission' || this.status === 'denied') {
      await this.requestPermission();
      return;
    }

    if (this.status === 'active' || this.status === 'waiting') {
      this.userPaused = true;
      this.detachListeners();
      this.rawTargetX = 0;
      this.rawTargetY = 0;
      this.x = 0;
      this.y = 0;
      this.setStatus('paused');
      return;
    }

    if (this.status === 'paused') {
      this.userPaused = false;
      this.recalibrate();
      this.setStatus(this.hasReading ? 'active' : 'waiting');
      this.attachListeners();
    }
  }

  public dispose(): void {
    this.detachListeners();
    this.hasReading = false;
    this.neutralBeta = null;
    this.neutralGamma = null;
    this.rawTargetX = 0;
    this.rawTargetY = 0;
    this.x = 0;
    this.y = 0;
  }
}

export const gyroscope = new GyroscopeController();
