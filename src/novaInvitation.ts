import type { NovaChatPanel } from "./novaChatPanel";
import { NovaLink, type DroneContext } from "./novaLink";
import { NovaLinkHost, NovaRefusal } from "./novaLinkHost";
import { NovaLocalHost } from "./novaLocalHost";
import type { NovaPilotReactions } from "./novaPilotReactions";

type Controls = {
  toggle: HTMLButtonElement;
  local: HTMLButtonElement;
  copy: HTMLButtonElement;
  heading: HTMLElement;
  status: HTMLElement;
  note: HTMLElement;
};

/** Do not open a network connection until the player explicitly invites an agent. */
export class NovaInvitation {
  private host?: NovaLinkHost | NovaLocalHost;
  private link?: NovaLink;
  private code = "";
  private readonly note: string;

  constructor(
    private readonly ui: Controls,
    private readonly context: Omit<DroneContext, "say" | "changed">,
    private readonly panel: NovaChatPanel,
    private readonly reactions: NovaPilotReactions,
    signal: AbortSignal
  ) {
    this.note = ui.note.textContent ?? "";
    ui.local.addEventListener("click", () => this.invite(true), { signal });
    this.render();
    ui.toggle.addEventListener("click", () => this.host ? this.disconnect() : this.invite(), { signal });
    ui.copy.addEventListener("click", () => void this.copyCode(), { signal });
  }

  private invite(local = false): void {
    if (this.host) return;
    if (this.context.state() !== "playing") {
      this.panel.receive("system", "Turn on the drone with N in the game before inviting Nova.");
      return;
    }
    const host = this.host = local ? new NovaLocalHost() : new NovaLinkHost();
    this.render();
    void host.run(code => {
      if (this.host !== host) return;
      this.code = code;
      this.link = new NovaLink({
        ...this.context,
        changed: () => this.render(),
        say: text => {
          this.panel.receive("nova", text);
          this.reactions.receive(text);
        }
      });
      this.render();
    }, async call => {
      if (this.host !== host || !this.link) throw new NovaRefusal("Invitation ended");
      return this.link.execute(call);
    }).catch(() => {
      if (this.host !== host) return;
      this.disconnect();
      this.panel.receive("system", "Connection lost. Local chat restored. Invite again for a new code.");
    });
  }

  disconnect(): void {
    if (!this.host) return;
    const { host, link } = this;
    this.host = this.link = undefined;
    this.code = "";
    const waiting = link?.waiting;
    host.close();
    link?.close();
    this.render();
    if (waiting) this.panel.receive("system", "Disconnected. Outstanding questions were cleared.");
  }

  send(text: string): boolean {
    if (!this.link) return false;
    this.link.ask(text);
    return true;
  }

  update(delta: number): void {
    this.link?.update(delta);
  }

  private render(): void {
    const { status, note, toggle, heading, copy } = this.ui;
    const linked = !!this.link;
    const pending = this.link?.waiting ?? 0;
    const local = this.host instanceof NovaLocalHost;
    const development = !!import.meta.hot && ["127.0.0.1", "localhost"].includes(location.hostname);
    this.ui.local.hidden = !development || !!this.host;
    this.reactions.linked = linked;
    toggle.textContent = this.host ? "Disconnect" : development ? "Colony Link" : "Invite Nova";
    copy.hidden = !this.code;
    heading.textContent = linked && this.link?.claimed ? local ? "This PC" : "Colony Link"
      : this.code ? this.code.match(/.{4}/g)!.join("-") : development ? "Invite Nova" : "Colony Link";
    status.textContent = linked
      ? (this.link?.claimed ? "Nova connected" : "Invitation open") + (pending ? " · " + pending + " waiting" : "")
      : this.host ? "Connecting…" : "Local chat + commands";
    note.textContent = linked
      ? this.link?.claimed ? "Live chat and drone view · commands stay local."
        : local ? "Copy this invitation to Codex on this PC." : "Send this code to Nova. Chat will wait for the agent."
      : this.note;
  }

  private async copyCode(): Promise<void> {
    const code = this.code;
    if (!code) return;
    try {
      await navigator.clipboard.writeText(this.host instanceof NovaLocalHost
        ? "Join my Voxel drone on local port " + location.port + " with invitation " + code : code);
      if (this.code === code) this.ui.note.textContent = "Code copied. Paste it into your conversation with Nova.";
    } catch {
      if (this.code === code) {
        this.ui.heading.textContent = code;
        this.ui.note.textContent = "Select and copy the code above.";
      }
    }
  }
}
