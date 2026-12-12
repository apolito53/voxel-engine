import { NovaRefusal, type NovaCall, type NovaResult } from "./novaLinkHost";

// A single private local invitation is the driver's capability. No shared HTTP
// relay, URL credentials, clipboard reads, local storage or auto-reconnection.
export class NovaLocalHost {
  private end?: () => void;

  close(): void {
    this.end?.();
  }

  run(ready: (code: string) => void, execute: (call: NovaCall) => Promise<NovaResult>): Promise<void> {
    const hot = import.meta.hot;
    if (!hot) throw Error("Local development server required");
    const code = crypto.randomUUID().replaceAll("-", "").toUpperCase();
    const connectionId = crypto.randomUUID();
    let generation = 0;
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => fail(), 5000);
      const invited = (id: string) => {
        if (id !== code) return;
        clearTimeout(timeout);
        ready(code);
      };
      const command = async (call: Pick<NovaCall, "id" | "name" | "args"> & { code: string }) => {
        if (call.code !== code) return;
        const { id, name, args } = call;
        try {
          const output = await execute({ id, name, args, connectionId, driverGeneration: generation });
          if (name === "nova_claim" || name === "nova_release") generation++;
          if (this.end) hot.send("nova:result", { id, code, output });
        } catch (e) {
          const error = e instanceof NovaRefusal ? e.message : "Drone unavailable";
          if (this.end) hot.send("nova:result", { id, code, error });
        }
      };
      const fail = () => {
        reject(Error("Local server unavailable"));
        this.close();
      };
      this.end = () => {
        this.end = undefined;
        clearTimeout(timeout);
        hot.off("nova:ready", invited);
        hot.off("nova:call", command);
        hot.off("vite:ws:disconnect", fail);
        hot.send("nova:end", code);
        resolve();
      };
      hot.on("nova:ready", invited);
      hot.on("nova:call", command);
      hot.on("vite:ws:disconnect", fail);
      hot.send("nova:invite", code);
    });
  }
}
