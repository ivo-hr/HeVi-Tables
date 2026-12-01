#!/usr/bin/env node
// Entry point for `npm run deploy`, `npm run deploy:preview` and friends.
// On Windows the work happens inside WSL Ubuntu (see scripts/netlify-wsl.sh);
// on Linux and macOS the same script runs directly.
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const distro = process.env.TABLAZO_WSL_DISTRO || "Ubuntu";

function run(command, commandArgs) {
  const result = spawnSync(command, commandArgs, { stdio: "inherit" });
  if (result.error) {
    console.error(result.error.message);
    process.exit(1);
  }
  process.exit(result.status ?? 1);
}

if (process.platform === "win32") {
  const toWsl = spawnSync("wsl.exe", ["-d", distro, "--", "wslpath", "-a", root.replaceAll("\\", "/")], {
    encoding: "utf8"
  });
  if (toWsl.status !== 0) {
    console.error(`WSL distro "${distro}" is not available. See docs/CLOUD_SETUP.md, Part 0.`);
    process.exit(1);
  }
  const wslRoot = toWsl.stdout.trim();
  run("wsl.exe", ["-d", distro, "--", "bash", `${wslRoot}/scripts/netlify-wsl.sh`, wslRoot, ...args]);
} else {
  run("bash", [path.join(root, "scripts/netlify-wsl.sh"), root, ...args]);
}
