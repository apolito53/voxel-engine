// Browser side of Colony Link's outbound /v1/host protocol. The private MCP
// credential stays with the relay. A host ticket lives only for this invitation.
const RELAY = "https://nova-colony.fly.dev/v1/host/";

export type NovaCall = {
  id: string;
  name: string;
  args: Record<string, unknown>;
  connectionId: string;
  driverGeneration: number;
};

export type NovaImage = { data: string; mimeType: "image/png" };
export type NovaResult = { value: unknown; image?: NovaImage };

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isCall(value: unknown): value is NovaCall {
  return record(value) && typeof value.id === "string" && typeof value.name === "string"
    && record(value.args) && typeof value.connectionId === "string" && value.connectionId.length > 0
    && typeof value.driverGeneration === "number" && Number.isSafeInteger(value.driverGeneration)
    && value.driverGeneration >= 0;
}

export class NovaLinkHost {
  private readonly stop = new AbortController();
  private ticket?: { code: string; token: string };

  constructor(private readonly send: typeof fetch = fetch.bind(globalThis)) {}

  async run(
    ready: (code: string) => void,
    execute: (call: NovaCall) => Promise<NovaResult>
  ): Promise<void> {
    const opened = await this.request("open", { label: "Voxel Engine / Nova drone", kind: "browser" });
    if (typeof opened.sessionId !== "string" || !/^[A-Z2-9]{16}$/.test(opened.sessionId)
      || typeof opened.hostToken !== "string" || !opened.hostToken) throw Error("Invalid invitation");
    this.ticket = { code: opened.sessionId, token: opened.hostToken };
    if (this.stop.signal.aborted) return this.close();
    ready(this.ticket.code);
    while (!this.stop.signal.aborted) {
      const { call } = await this.request("poll");
      if (call === null) continue;
      if (!isCall(call)) throw Error("Invalid relay request");
      if (this.stop.signal.aborted) return;
      let answer;
      try {
        answer = { ok: true, output: await execute(call) };
      } catch (error) {
        // Relay only deliberate domain errors, never renderer/network details.
        answer = { ok: false, error: error instanceof NovaRefusal ? error.message : "Drone unavailable" };
      }
      if (this.stop.signal.aborted) return;
      await this.request("result", { id: call.id, ...answer });
    }
  }

  close(): void {
    this.stop.abort();
    const ticket = this.ticket;
    this.ticket = undefined;
    if (ticket) {
      void this.send(RELAY + "close?sessionId=" + ticket.code, {
        method: "POST", keepalive: true, credentials: "omit", redirect: "error", referrerPolicy: "no-referrer",
        headers: { Authorization: "Bearer " + ticket.token, "Content-Type": "application/json" }, body: "{}"
      }).catch(() => {});
    }
  }

  private async request(path: "open" | "poll" | "result", body?: unknown) {
    const ticket = this.ticket;
    const response = await this.send(RELAY + path + (ticket ? "?sessionId=" + ticket.code : ""), {
      method: body ? "POST" : "GET", cache: "no-store", credentials: "omit",
      redirect: "error", referrerPolicy: "no-referrer",
      signal: AbortSignal.any([this.stop.signal, AbortSignal.timeout(path === "poll" ? 24000 : 9000)]),
      headers: {
        ...(ticket ? { Authorization: "Bearer " + ticket.token } : {}),
        ...(body ? { "Content-Type": "application/json" } : {})
      },
      body: body ? JSON.stringify(body) : undefined
    });
    if (!response.ok) throw Error("Relay unavailable");
    const result: unknown = await response.json();
    if (!record(result)) throw Error("Invalid response");
    return result;
  }
}

export class NovaRefusal extends Error {}
