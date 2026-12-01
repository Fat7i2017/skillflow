import { networkInterfaces } from "node:os";
import { spawn } from "node:child_process";
import { readFileSync, writeFileSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("..", import.meta.url));
const address = networkInterfaces().en0?.find((entry) => entry.family === "IPv4" && !entry.internal)?.address;
if (!address) {
  console.error("No Wi-Fi IPv4 address found on en0. Connect this Mac to Wi-Fi and retry.");
  process.exit(1);
}

console.log(`Open on another computer: http://${address}:5173/`);
const pidFile = join(root, ".skillflow-server.pid");
try {
  const runningPid = Number(readFileSync(pidFile, "utf8"));
  if (Number.isSafeInteger(runningPid) && runningPid > 0) {
    try {
      process.kill(runningPid, 0);
      console.log(`Skillflow LAN server is already running (PID ${runningPid}).`);
      process.exit(0);
    } catch (error) {
      if (error.code === "EPERM") {
        console.log(`Skillflow LAN server is already running (PID ${runningPid}).`);
        process.exit(0);
      }
      if (error.code !== "ESRCH") throw error;
    }
  }
} catch {
  rmSync(pidFile, { force: true });
}
const child = spawn(process.execPath, [join(root, "node_modules/vite/bin/vite.js"), "--host", "0.0.0.0", "--port", "5173", "--strictPort"], { cwd: root, stdio: "inherit" });
if (child.pid) writeFileSync(pidFile, String(child.pid));
const stop = (signal) => child.kill(signal);
process.on("SIGINT", () => stop("SIGINT"));
process.on("SIGTERM", () => stop("SIGTERM"));
child.on("exit", (code) => {
  try {
    if (Number(readFileSync(pidFile, "utf8")) === child.pid) rmSync(pidFile, { force: true });
  } catch { /* Another session may have removed the PID file. */ }
  process.exit(code ?? 0);
});
