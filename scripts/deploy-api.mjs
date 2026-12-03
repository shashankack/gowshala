import { spawn } from "node:child_process";

function run(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: "inherit", shell: true });
    child.on("error", reject);
    child.on("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${command} exited ${code}`));
    });
  });
}

await run("pnpm", ["exec", "vinext", "build"]);
await run("node", ["scripts/fix-video-length.mjs"]);
await run("pnpm", ["exec", "vinext-cloudflare", "deploy", "--skip-build", "--config", "dist/server/wrangler.json"]);
