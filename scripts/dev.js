const { spawn } = require("node:child_process");
const path = require("node:path");
const process = require("node:process");

const root = process.cwd();
const isWindows = process.platform === "win32";
const services = [
  { name: "backend", cwd: path.join(root, "backend") },
  { name: "frontend", cwd: path.join(root, "frontend") },
];
const children = [];

for (const { name, cwd } of services) {
  console.log("Iniciando " + name + "...");
  const command = isWindows ? process.env.ComSpec || "cmd.exe" : "npm";
  const args = isWindows ? ["/d", "/s", "/c", "npm run dev"] : ["run", "dev"];
  children.push(spawn(command, args, { cwd, stdio: "inherit" }));
}

let stopping = false;
function terminate(child, signal) {
  if (!child.pid) return;
  if (!isWindows) {
    child.kill(signal);
    return;
  }
  const killer = spawn("taskkill", ["/PID", String(child.pid), "/T", "/F"], {
    stdio: "ignore",
    windowsHide: true,
  });
  killer.on("error", () => child.kill(signal));
}

function stop(signal = "SIGTERM") {
  if (stopping) return;
  stopping = true;
  for (const child of children) terminate(child, signal);
}

process.once("SIGINT", () => stop("SIGINT"));
process.once("SIGTERM", () => stop("SIGTERM"));

for (const child of children) {
  child.on("error", (error) => {
    console.error("Não foi possível iniciar um dos serviços:", error.message);
    stop();
    process.exitCode = 1;
  });
  child.on("exit", (code) => {
    if (!stopping && code !== 0) {
      console.error("Um serviço encerrou com código " + code + ".");
      stop();
      process.exitCode = code ?? 1;
    }
  });
}
