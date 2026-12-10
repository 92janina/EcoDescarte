import { spawn } from "node:child_process";
import path from "node:path";
import process from "node:process";

const root = process.cwd();
const services = [
  { name: "backend", cwd: path.join(root, "backend") },
  { name: "frontend", cwd: path.join(root, "frontend") },
];

const children = services.map(({ cwd, name }) => {
  console.log(`Iniciando ${name}...`);
  return spawn("npm", ["run", "dev"], {
    cwd,
    stdio: "inherit",
    shell: process.platform === "win32",
  });
});

let stopping = false;
function stop(signal) {
  if (stopping) return;
  stopping = true;
  for (const child of children) {
    if (!child.killed) child.kill(signal);
  }
}

process.on("SIGINT", () => stop("SIGINT"));
process.on("SIGTERM", () => stop("SIGTERM"));

for (const child of children) {
  child.on("error", (error) => {
    console.error("Não foi possível iniciar um dos serviços:", error.message);
    stop("SIGTERM");
    process.exitCode = 1;
  });
  child.on("exit", (code) => {
    if (!stopping && code !== 0) {
      console.error(`Um serviço encerrou com código ${code}.`);
      stop("SIGTERM");
      process.exitCode = code ?? 1;
    }
  });
}
