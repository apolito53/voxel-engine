import type { ClickFireMode } from "./clickFireMode";
import { requireElement } from "./dom";
import type { InventoryLane } from "./inventory";
import type { ItemAction, ItemUseButton } from "./items";
import type { PlayerController } from "./player";
import { connectTouchFullscreen } from "./touchFullscreen";
import { TouchInput, touchSensitivity, touchStick } from "./touchInput";

const LOOK_KEY = "voxel-touch-sensitivity";
const ICONS = {
  Expand: "M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5",
  Shrink: "M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5",
  Unarmed: "M6 12V6a1.5 1.5 0 0 1 3 0v4-6a1.5 1.5 0 0 1 3 0v6-5a1.5 1.5 0 0 1 3 0v6-3a1.5 1.5 0 0 1 3 0v7l-3 6H9l-7-8q0-3 2-2l2 2",
  Edit: "m4 16 11-11 4 4L8 20H4zM15 5l2-2 4 4-2 2M12 20h8",
  Throw: "M19 12a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM3 10C0 16 2 20 14 15S21 4 18 6",
  Fire: "M14 2 4 14h7l-1 8 10-13h-7z",
  Aim: "M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0ZM12 1v6m0 10v6M1 12h6m10 0h6M12 12h.01",
  Erase: "M3 7h18M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6m4-6v6",
  Place: "M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10"
};

const ACTIONS = {
  "none": "Unarmed",
  "terrain:mine-block": "Edit",
  "terrain:place-block": "Place",
  "terrain:erase-block": "Erase",
  "physics:throw-core": "Throw",
  "physics:fire-hitscan-core": "Fire"
} as const;

function glyph(name: keyof typeof ICONS): SVGSVGElement {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const path = document.createElementNS(svg.namespaceURI, "path");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  path.setAttribute("d", ICONS[name]);
  svg.append(path);
  return svg;
}

export function touchToolIcon(action: ItemAction): SVGSVGElement {
  return glyph(ACTIONS[action.kind]);
}

function toolLabels(primary: ItemAction, secondary: ItemAction) {
  const main = ACTIONS[primary.kind];
  const aim = primary.kind === "physics:throw-core" || primary.kind === "physics:fire-hitscan-core";
  return [main, aim ? "Aim" : ACTIONS[secondary.kind]] as const;
}

export function touchToolHint(primary: ItemAction, secondary: ItemAction): string {
  return toolLabels(primary, secondary).filter(label => label !== "Unarmed").join(" · ") || "No action";
}

type Hold = "move" | "look" | "swipe" | "tap" | "jump" | "crouch" | ItemUseButton;
type Contact = {
  readonly role: Hold;
  readonly target: HTMLElement;
  readonly radius: number;
  x: number;
  y: number;
};

type TouchOptions = {
  readonly player: PlayerController;
  readonly signal: AbortSignal;
  readonly hotbar: HTMLElement;
  readonly onInputChange: () => void;
  readonly onUse: (button: ItemUseButton, held: boolean) => void;
  readonly onSelect: (index: number) => void;
  readonly onInventory: () => void;
  readonly onLane: () => void;
  readonly onFireMode: () => void;
  readonly onChat: () => void;
  readonly onTalk: () => void;
  readonly onTap: () => void;
  readonly canPlay: () => boolean;
};

/** Own each finger from initial contact to release, even while it crosses another control. */
export class TouchControls {
  private readonly input = new TouchInput();
  private readonly contacts = new Map<number, Contact>();
  private readonly taps = new Map<HTMLElement, () => void>();
  private readonly sprint = requireElement<HTMLButtonElement>("#touch-sprint");
  private readonly flight = requireElement<HTMLButtonElement>("#touch-flight");
  private readonly jump = requireElement<HTMLElement>('[data-hold="jump"] span');
  private readonly crouch = requireElement<HTMLElement>('[data-hold="crouch"] span');
  private readonly primary = requireElement<HTMLButtonElement>('[data-hold="primary"]');
  private readonly secondary = requireElement<HTMLButtonElement>('[data-hold="secondary"]');
  private readonly mode = requireElement<HTMLButtonElement>("#touch-mode");
  private readonly lane = requireElement<HTMLElement>("#touch-lane span");
  private flying = false;
  private consumeClick = false;

  constructor(private readonly options: TouchOptions) {}

  connect(): void {
    const { signal, player, onInventory, onLane, onChat, onFireMode } = this.options;
    const listen = { signal };
    const bind = (selector: string, callback: () => void) => {
      this.taps.set(requireElement<HTMLElement>(selector), callback);
    };
    bind("#touch-pause", () => player.pause());
    bind("#touch-chat", onChat);
    this.connectFullscreen();
    bind("#touch-inventory", onInventory);
    bind("#touch-lane", onLane);
    bind("#touch-mode", onFireMode);
    bind("#touch-sprint", () => {
      this.input.sprint = !this.input.sprint;
      this.sprint.setAttribute("aria-pressed", String(this.input.sprint));
    });
    bind("#touch-flight", () => {
      player.toggleFlight();
      this.syncFlight();
    });
    bind(".friendly-npc-prompt", this.options.onTalk);
    // Browsers omit click for the second finger. Handle touch on release and
    // retain keyboard / assistive activation without processing a tap twice.
    document.addEventListener("click", event => {
      // A release can reveal another button under this finger (for example
      // Exit to Home under the inventory shortcut). Swallow the compatibility
      // click before it can activate that newly visible menu control.
      if (event.detail && this.consumeClick) {
        this.consumeClick = false;
        event.preventDefault();
        event.stopImmediatePropagation();
        return;
      }
      if (event.detail !== 0 || !this.enabled || !(event.target instanceof Element)) return;
      const button = event.target.closest("button");
      if (button) this.activate(button);
    }, { capture: true, signal });

    const slider = requireElement<HTMLInputElement>("#touch-look-slider");
    const value = requireElement<HTMLElement>("#touch-look-value");
    try {
      this.input.sensitivity = touchSensitivity(Number(localStorage.getItem(LOOK_KEY) ?? 100));
    } catch { /* Private browsing may disable preferences. */ }
    slider.value = String(Math.round(this.input.sensitivity * 100));
    value.textContent = slider.value + "%";
    slider.addEventListener("input", () => {
      this.input.sensitivity = touchSensitivity(slider.valueAsNumber);
      value.textContent = slider.value + "%";
      try { localStorage.setItem(LOOK_KEY, slider.value); } catch { /* Session only. */ }
    }, listen);

    // Detect the input that actually opens a world, including on hybrid laptops.
    document.addEventListener("pointerdown", event => this.start(event), { capture: true, signal });
    document.addEventListener("pointermove", event => this.move(event), listen);
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"] as const) {
      document.addEventListener(type, event => this.end(event.pointerId, type !== "pointerup"), listen);
    }
    document.addEventListener("contextmenu", event => {
      if (this.enabled && this.options.canPlay()) event.preventDefault();
    }, listen);
    // Some mobile keyboards resize only the visual viewport. Keep the terminal
    // above it without resizing the renderer or offsetting the aim reticle.
    const viewport = window.visualViewport;
    if (viewport) {
      const terminal = requireElement<HTMLElement>("#nova-chat");
      const fitTerminal = () => {
        const inset = Math.max(0, innerHeight - viewport.offsetTop - viewport.height);
        terminal.classList.toggle("is-short", viewport.height < 330);
        terminal.style.setProperty("--keyboard-inset", inset + "px");
        terminal.style.setProperty("--visible-height", viewport.height + "px");
      };
      viewport.addEventListener("resize", fitTerminal, listen);
      viewport.addEventListener("scroll", fitTerminal, listen);
      fitTerminal();
    }
    signal.addEventListener("abort", () => {
      this.reset();
      player.touchInput = null;
      document.body.classList.remove("touch-mode");
    }, { once: true });
    this.setEnabled(window.matchMedia("(pointer: coarse)").matches);
  }

  get enabled(): boolean {
    return this.options.player.touchInput === this.input;
  }

  get hasContacts(): boolean {
    return this.contacts.size > 0;
  }

  private connectFullscreen(): void {
    // An installed game can already fill the screen without an API session to exit.
    if (window.matchMedia("(display-mode: fullscreen)").matches && !document.fullscreenElement) return;
    const { signal } = this.options;
    const buttons = document.querySelectorAll<HTMLButtonElement>("[data-fullscreen]");
    const status = requireElement<HTMLElement>("#fullscreen-status");
    let timeout: number | undefined;
    const clear = () => {
      window.clearTimeout(timeout);
      status.textContent = "";
    };
    const toggle = connectTouchFullscreen(document, signal, active => {
      clear();
      const label = active ? "Exit fullscreen" : "Fullscreen";
      for (const button of buttons) {
        button.hidden = false;
        button.title = label;
        button.setAttribute("aria-label", label);
        button.replaceChildren(glyph(active ? "Shrink" : "Expand"));
        if (button.id === "home-fullscreen") button.append(label);
      }
    }, () => {
      clear();
      status.textContent = "Fullscreen unavailable. Try opening the game in your main browser.";
      timeout = window.setTimeout(clear, 4500);
    });
    if (!toggle) {
      requireElement<HTMLElement>("#fullscreen-hint").hidden = false;
      return;
    }
    // Menu buttons get native clicks. Play uses the same multi-touch release
    // path as Pause, including when another finger is holding a stick.
    for (const button of buttons) {
      if (button.id === "touch-fullscreen") this.taps.set(button, toggle);
      else button.addEventListener("click", toggle, { signal });
    }
    signal.addEventListener("abort", clear, { once: true });
  }

  private activate(button: HTMLElement): void {
    if (!this.options.canPlay() || !button.isConnected || button.hidden) return;
    if (button.dataset.slot !== undefined) this.options.onSelect(Number(button.dataset.slot));
    else this.taps.get(button)?.();
  }

  private setEnabled(enabled: boolean): void {
    if (enabled === this.enabled) return;
    const { player } = this.options;
    player.touchInput = enabled ? this.input : null;
    document.body.classList.toggle("touch-mode", enabled);
    if (enabled && player.locked) document.exitPointerLock?.();
    this.options.onInputChange();
  }

  private start(event: PointerEvent): void {
    this.consumeClick = false;
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (event.pointerType === "mouse") {
      if (!this.contacts.size) this.setEnabled(false);
      return;
    }
    if (event.pointerType !== "touch" && event.pointerType !== "pen") return;
    this.setEnabled(true);
    if (!this.options.canPlay()) return;
    const canvas = this.options.player.domElement;
    const control = target.closest<HTMLElement>("[data-hold]");
    const button = target.closest("button");
    const tap = button && (this.taps.has(button) || button.hasAttribute("data-slot")) ? button : null;
    if (!control && !tap && target !== canvas) return;
    event.preventDefault();
    const role = (control?.dataset.hold ?? (tap ? "tap" : "swipe")) as Hold;
    for (const contact of this.contacts.values()) {
      if (contact.role === role && (role !== "tap" || contact.target === tap)) return;
    }
    const owner = control ?? tap ?? canvas;
    const stick = role === "move" || role === "look" ? owner.getBoundingClientRect() : null;
    const contact = {
      role, target: owner,
      radius: stick ? stick.width * 0.34 : 0,
      x: stick ? stick.left + stick.width / 2 : event.clientX,
      y: stick ? stick.top + stick.height / 2 : event.clientY
    };
    this.contacts.set(event.pointerId, contact);
    // A hybrid machine can still be releasing mouse lock on its first touch.
    // Document-level listeners keep tracking that contact until release.
    if (!this.options.player.locked) owner.setPointerCapture(event.pointerId);
    (control ?? tap)?.classList.add("is-held");
    if (stick) this.move(event);
    if (role === "jump") this.input.pressJump();
    if (role === "crouch") this.input.crouch = true;
    if (role === "primary" || role === "secondary") this.options.onUse(role, true);
  }

  private move(event: PointerEvent): void {
    const contact = this.contacts.get(event.pointerId);
    if (!contact) return;
    const { role, x, y, radius, target } = contact;
    const dx = event.clientX - x;
    const dy = event.clientY - y;
    if (role === "tap") {
      if (Math.hypot(dx, dy) > 14) this.end(event.pointerId, true);
    } else if (role === "move" || role === "look") {
      const axis = touchStick(dx, dy, radius);
      this.input[role] = axis;
      target.style.setProperty("--dx", axis.x * radius + "px");
      target.style.setProperty("--dy", axis.y * radius + "px");
    } else if (role === "swipe" || role === "primary" || role === "secondary") {
      // A thumb holding a tool can still track a target without a third finger.
      const scale = this.input.sensitivity * Math.PI / Math.min(520, window.innerWidth);
      this.options.player.applyLookDelta(dx * scale, dy * scale);
      contact.x = event.clientX;
      contact.y = event.clientY;
    }
  }

  private end(id: number, cancelled: boolean): void {
    const contact = this.contacts.get(id);
    if (!contact) return;
    this.contacts.delete(id);
    if (!cancelled) this.consumeClick = true;
    const { role, target } = contact;
    if (target.hasPointerCapture(id)) target.releasePointerCapture(id);
    target.classList.remove("is-held");
    if (role === "move" || role === "look") {
      this.input[role] = { x: 0, y: 0 };
      target.style.removeProperty("--dx");
      target.style.removeProperty("--dy");
    }
    if (role === "jump") this.input.releaseJump(cancelled);
    if (role === "crouch") this.input.crouch = false;
    if (role === "primary" || role === "secondary") this.options.onUse(role, false);
    if (role === "tap" && !cancelled) {
      this.options.onTap();
      this.activate(target);
    }
  }

  releaseTools(): void {
    for (const [id, { role }] of this.contacts) {
      if (role === "primary" || role === "secondary") this.end(id, true);
    }
  }

  reset(): void {
    for (const id of this.contacts.keys()) this.end(id, true);
    this.input.reset();
    this.sprint.setAttribute("aria-pressed", "false");
  }

  syncFlight(): void {
    if (this.flying === this.options.player.flying) return;
    this.flying = this.options.player.flying;
    this.flight.setAttribute("aria-pressed", String(this.flying));
    this.jump.textContent = this.flying ? "Up" : "Jump";
    this.crouch.textContent = this.flying ? "Down" : "Crouch";
  }

  syncHotbar(primary: ItemAction, secondary: ItemAction, lane: InventoryLane, mode: ClickFireMode): void {
    const [main, alt] = toolLabels(primary, secondary);
    this.primary.hidden = main === "Unarmed";
    this.secondary.hidden = alt === "Unarmed";
    this.primary.replaceChildren(glyph(main), main);
    this.secondary.replaceChildren(glyph(alt), alt);
    this.mode.hidden = this.primary.hidden;
    this.mode.textContent = mode === "full" ? "Auto" : "Semi";
    this.mode.setAttribute("aria-label", "Full Auto");
    this.mode.setAttribute("aria-pressed", String(mode === "full"));
    this.lane.textContent = lane === "items" ? "Blocks" : "Items";
    this.revealSelection();
  }

  revealSelection(): void {
    if (!this.enabled) return;
    requestAnimationFrame(() => {
      if (this.options.signal.aborted || !this.enabled) return;
      const slot = this.options.hotbar.querySelector<HTMLElement>(".is-active");
      const row = slot?.parentElement;
      if (slot && row) row.scrollLeft = slot.offsetLeft - (row.clientWidth - slot.offsetWidth) / 2;
    });
  }
}
