type FullscreenDocument = Document & {
  readonly webkitFullscreenEnabled?: boolean;
  readonly webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => void;
};

/** Use the page root so the canvas, touch controls and menus stay together. */
export function connectTouchFullscreen(
  doc: FullscreenDocument,
  signal: AbortSignal,
  onChange: (active: boolean) => void,
  onError: () => void
) {
  const root = doc.documentElement as HTMLElement & { webkitRequestFullscreen?: () => void };
  const standard = typeof root.requestFullscreen === "function" && typeof doc.exitFullscreen === "function";
  const webkit = typeof root.webkitRequestFullscreen === "function" && typeof doc.webkitExitFullscreen === "function";
  const enabled = standard ? doc.fullscreenEnabled : doc.webkitFullscreenEnabled;
  if ((!standard && !webkit) || enabled === false) return null;

  const active = () => (standard ? doc.fullscreenElement : doc.webkitFullscreenElement) === root;
  const sync = () => onChange(active());
  doc.addEventListener(standard ? "fullscreenchange" : "webkitfullscreenchange", sync, { signal });
  // Older WebKit reports failures via events instead of a rejected promise.
  if (!standard) doc.addEventListener("webkitfullscreenerror", onError, { signal });
  sync();

  let pending = false;
  return async () => {
    if (pending || signal.aborted) return;
    pending = true;
    try {
      // Request directly in the tap handler, while user activation is available.
      if (standard) {
        if (active()) await doc.exitFullscreen();
        else await root.requestFullscreen({ navigationUI: "hide" });
      } else if (active()) {
        await doc.webkitExitFullscreen?.();
      } else {
        await root.webkitRequestFullscreen?.();
      }
    } catch {
      if (!signal.aborted) onError();
    } finally {
      pending = false;
    }
  };
}
