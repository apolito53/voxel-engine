import { randomUUID } from "node:crypto";
import type { Plugin, WebSocketClient } from "vite";
import type { NovaCall } from "../src/novaLinkHost";

type Visit = {
  client: WebSocketClient;
  close: () => void;
  pending?: { id: string; finish: (status: number, data: unknown) => void };
};

/** Development only. A browser supplies its own unguessable invitation over
 * its existing Vite socket. Never broadcast calls, list visits or persist codes. */
export function localNovaPlugin(): Plugin {
  return {
    name: "voxel-local-nova",
    configureServer(server) {
      const visits = new Map<string, Visit>();
      server.ws.on("nova:invite", (code: unknown, client) => {
        if (typeof code !== "string" || !/^[A-F0-9]{32}$/.test(code) || visits.has(code)) return;
        if (visits.size >= 16) return;
        const close = () => {
          const visit = visits.get(code);
          if (!visit || visit.client.socket !== client.socket) return;
          visits.delete(code);
          visit.pending?.finish(410, { error: "Invitation closed" });
          client.socket.off("close", close);
        };
        visits.set(code, { client, close });
        client.socket.once("close", close);
        client.send("nova:ready", code);
      });
      server.ws.on("nova:end", (code: unknown, client) => {
        if (typeof code !== "string") return;
        const visit = visits.get(code);
        if (!visit || visit.client.socket !== client.socket) return;
        visit.close();
      });
      server.ws.on("nova:result", (reply: { code: string; id: string; error?: string; output?: unknown }, client) => {
        const visit = visits.get(reply?.code);
        if (!visit || visit.client.socket !== client.socket || !visit.pending || visit.pending.id !== reply.id) return;
        visit.pending.finish(reply.error ? 409 : 200, reply.error ? { error: reply.error } : reply.output);
      });
      server.middlewares.use("/__voxel_nova", async (req, res) => {
        function send(status: number, data: unknown) {
          res.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
          res.end(JSON.stringify(data));
        }
        // CLI only. The browser never uses HTTP to issue an agent call.
        if (req.method !== "POST" || req.headers.origin || req.headers["sec-fetch-site"] ||
          !["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(req.socket.remoteAddress ?? "") ||
          !/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(req.headers.host ?? "")) {
          return send(403, { error: "Local agent only" });
        }
        const token = /^Bearer ([A-F0-9]{32})$/.exec(req.headers.authorization ?? "");
        const visit = token ? visits.get(token[1]) : undefined;
        if (!visit) return send(401, { error: "Invalid or expired Nova invitation" });
        try {
          let text = "";
          req.setEncoding("utf8");
          for await (const part of req) {
            text += part;
            if (text.length > 4096) return send(413, { error: "Request too large" });
          }
          const { name, args = {} } = JSON.parse(text);
          if (typeof name !== "string" || !args || typeof args !== "object" || Array.isArray(args)) throw Error();
          if (visit.pending) return send(409, { error: "Wait for the previous request" });
          if (visits.get(token![1]) !== visit) return send(410, { error: "Invitation closed" });
          const id = randomUUID();
          const timer = setTimeout(() => finish(504, { error: "Game did not respond. Check visibility." }), 10000);
          function finish(status: number, data: unknown) {
            clearTimeout(timer);
            if (visit?.pending?.id !== id) return;
            visit.pending = undefined;
            send(status, data);
          }
          visit.pending = { id, finish };
          const call: Pick<NovaCall, "id" | "name" | "args"> = { id, name, args };
          visit.client.send("nova:call", { ...call, code: token![1] });
        } catch {
          send(400, { error: "Invalid Nova request" });
        }
      });
    }
  };
}
