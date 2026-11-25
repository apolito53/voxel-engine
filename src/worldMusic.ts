const TRACK_URL = new URL("../assets/music/between-arrivals.mp3", import.meta.url).href;

/** One streaming voice and one silence timer for the lifetime of a world visit. */
export class WorldMusic {
  private readonly source: MediaElementAudioSourceNode;
  private remainingMs = 20_000 + Math.random() * 25_000;
  private deadlineMs = 0;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private active = false;
  private needsGesture = false;
  private playAttempt = 0;

  constructor(context: AudioContext, output: GainNode, private readonly track = new Audio()) {
    this.track.preload = "none";
    this.source = context.createMediaElementSource(this.track);
    this.source.connect(output);
    this.track.addEventListener("ended", this.waitForNextTrack);
    this.track.addEventListener("error", this.waitForNextTrack);
  }

  setActive(active: boolean): void {
    if (active === this.active) return;
    this.active = active;
    if (active) {
      if (this.remainingMs > 0) this.schedule();
      else this.play();
      return;
    }

    if (this.timer !== null) {
      this.remainingMs = Math.max(0, this.deadlineMs - performance.now());
      clearTimeout(this.timer);
      this.timer = null;
    }
    this.playAttempt++;
    this.track.pause();
  }

  retryFromUserGesture(): void {
    if (this.active && this.needsGesture) this.play();
  }

  dispose(): void {
    this.setActive(false);
    this.track.removeEventListener("ended", this.waitForNextTrack);
    this.track.removeEventListener("error", this.waitForNextTrack);
    this.source.disconnect();
    this.track.removeAttribute("src");
    this.track.load();
  }

  private schedule(): void {
    this.deadlineMs = performance.now() + this.remainingMs;
    this.timer = setTimeout(() => {
      this.timer = null;
      this.remainingMs = 0;
      this.play();
    }, this.remainingMs);
  }

  private play(): void {
    const attempt = ++this.playAttempt;
    this.needsGesture = false;
    if (!this.track.src) this.track.src = TRACK_URL;
    else if (this.track.error) this.track.load();
    void this.track.play().catch((error: unknown) => {
      if (attempt !== this.playAttempt) return;
      if (error instanceof DOMException && error.name === "NotAllowedError") {
        this.needsGesture = true;
      } else {
        this.waitForNextTrack();
      }
    });
  }

  private readonly waitForNextTrack = (): void => {
    // A media error can also reject play(). Schedule just one retry.
    if (this.timer !== null) return;
    this.playAttempt++;
    this.needsGesture = false;
    this.remainingMs = (10 + Math.random() * 10) * 60_000;
    if (this.active) this.schedule();
  };
}
