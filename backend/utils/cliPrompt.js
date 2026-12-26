
/**
 * Reads one line from the terminal.
 * When hidden is true, passwords are not echoed on screen.
 * Refuses non-interactive input so secrets aren't piped into scripts.
 */
export function readInput(question, { hidden = false } = {}) {
  return new Promise((resolve, reject) => {
    const { stdin, stdout } = process;

    if (!stdin.isTTY || typeof stdin.setRawMode !== "function") {
      reject(
        new Error(
          "This script must be run in an interactive terminal."
        )
      );
      return;
    }

    stdout.write(question);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");

    let value = "";

    const cleanup = () => {
      stdin.removeListener("data", onData);
      stdin.setRawMode(false);
      stdin.pause();
    };

    const onData = (chunk) => {
      if (chunk.startsWith("\u001b")) return;

      for (const ch of chunk) {
        if (ch === "\r" || ch === "\n" || ch === "\u0004") {
          cleanup();
          stdout.write("\n");
          resolve(value);
          return;
        }

        if (ch === "\u0003") {
          cleanup();
          stdout.write("\nCancelled.\n");
          process.exit(130);
        }

        if (ch === "\u007f" || ch === "\b") {
          if (value.length > 0) {
            value = [...value].slice(0, -1).join("");
            if (!hidden) stdout.write("\b \b");
          }
          continue;
        }

        if (ch < " ") continue;

        value += ch;
        if (!hidden) stdout.write(ch);
      }
    };

    stdin.on("data", onData);
  });
}
