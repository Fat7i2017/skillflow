import { readFileSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("..", import.meta.url));
const pidFile = join(root, ".skillflow-server.pid");
let pid;
try { pid = Number(readFileSync(pidFile, "utf8")); }
catch { console.log("Skillflow LAN server is not running."); process.exit(0); }

if (!Number.isSafeInteger(pid) || pid <= 0) {
  console.error("Invalid Skillflow server PID file.");
  process.exit(1);
}
try {
  process.kill(pid, "SIGTERM");
  rmSync(pidFile, { force: true });
  console.log("Stopped the Skillflow LAN server.");
} catch (error) {
  if (error.code === "ESRCH") {
    rmSync(pidFile, { force: true });
    console.log("Skillflow LAN server was already stopped.");
  } else throw error;
}
