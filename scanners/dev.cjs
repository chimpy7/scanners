// Keep the app's relative database path identical from either working directory.
process.chdir(__dirname);
const cli = require.resolve("next/dist/bin/next");
process.argv = [process.execPath, cli, "dev", "-H", "127.0.0.1", "-p", "3000"];

// Windows terminals can deliver Ctrl+C as input rather than a console signal.
// Route it to Next's shutdown handler, which owns the server child process.
if (process.platform === "win32" && process.stdin.isTTY) {
  const input = process.stdin;
  input.setRawMode(true);
  process.once("exit", () => input.setRawMode(false));
  input.on("data", (chunk) => {
    if (chunk.includes(3)) process.emit("SIGINT", "SIGINT");
  });
}
require(cli);
