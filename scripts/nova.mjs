// Local CLI for an invited agent. Read the private code from stdin, never argv.
// node scripts/nova.mjs PORT status|observe|events|wait|vision|claim|release|say|move|hold|follow|look [JSON]
import { readFileSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";

const [, , port, action, raw = "{}"] = process.argv;
const code = readFileSync(0, "utf8").trim().replaceAll("-", "").toUpperCase();
if (!/^\d{1,5}$/.test(port) || !/^[A-F0-9]{32}$/.test(code)) throw Error("Expected a local port and invitation on stdin.");
const args = JSON.parse(raw);
const url = "http://127.0.0.1:" + port + "/__voxel_nova";

async function call(name, input) {
  const response = await fetch(url, {
    method: "POST", redirect: "error", signal: AbortSignal.timeout(12000),
    headers: { Authorization: "Bearer " + code, "Content-Type": "application/json" },
    body: JSON.stringify({ name: "nova_" + name, args: input })
  });
  const data = await response.json();
  if (!response.ok) throw Error(data.error || "Nova unavailable");
  return data;
}

async function run() {
  if (action !== "wait") return call(action, args);
  const { after = 0, seconds = 30 } = args;
  if (!Number.isInteger(seconds) || seconds < 1 || seconds > 60) throw Error("Choose 1 to 60 seconds");
  const end = Date.now() + seconds * 1000;
  for (;;) {
    const data = await call("events", { after });
    if (data.value.next > after || data.value.unanswered || Date.now() >= end) return data;
    await delay(Math.min(1000, end - Date.now()));
  }
}

try {
  const result = await run();
  if (action === "vision") {
    if (result.image?.mimeType !== "image/png") throw Error("No drone image");
    process.stdout.write(Buffer.from(result.image.data, "base64"));
  } else {
    console.log(JSON.stringify(result.value));
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
