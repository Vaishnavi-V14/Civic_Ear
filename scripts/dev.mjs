import { spawn } from "node:child_process";

const isWindows = process.platform === "win32";
const npmCommand = isWindows ? "npm.cmd" : "npm";
const pythonCommand = isWindows ? "python.exe" : "python";

const children = [
  spawn(`${pythonCommand} -m uvicorn server:app --host 127.0.0.1 --port 8001`, {
    stdio: "inherit",
    shell: true,
    windowsHide: false,
  }),
  spawn(`${npmCommand} --prefix frontend run dev`, {
    stdio: "inherit",
    shell: true,
    windowsHide: false,
  }),
];

let stopping = false;

function stop(exitCode = 0) {
  if (stopping) return;
  stopping = true;

  for (const child of children) {
    if (!child.killed) {
      child.kill();
    }
  }

  setTimeout(() => process.exit(exitCode), 100);
}

for (let index = 0; index < children.length; index += 1) {
  const child = children[index];
  child.on("error", (error) => {
    console.error(error);
    if (index === 1) stop(1);
  });

  child.on("exit", (code) => {
    if (index === 1 && !stopping) {
      stop(code ?? 1);
    }
  });
}

process.on("SIGINT", () => stop(0));
process.on("SIGTERM", () => stop(0));
