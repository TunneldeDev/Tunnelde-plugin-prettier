import process from "node:process";
import { realpathSync } from "node:fs";
import readline from "node:readline";
import { fileURLToPath } from "node:url";
import { languages } from "./languages.mjs";
import { formatSource } from "./format.mjs";

export function renderView(locale = "en") {
  const zh = String(locale).startsWith("zh");
  return {
    title: "Prettier - Code Formatter",
    blocks: [
      {
        type: "form",
        id: "code",
        fields: [
          {
            id: "source",
            label: zh ? "代码" : "Code",
            type: "textarea",
            value: "",
            placeholder: zh ? "粘贴代码" : "Paste code",
          },
          {
            id: "language",
            label: zh ? "语言" : "Language",
            type: "select",
            value: "javascript",
            options: languages.map(({ id, name }) => ({
              value: id,
              label: name,
            })),
          },
          {
            id: "indent",
            label: zh ? "缩进" : "Indentation",
            type: "select",
            value: "2",
            options: [
              { value: "2", label: zh ? "2 空格" : "2 spaces" },
              { value: "4", label: zh ? "4 空格" : "4 spaces" },
              { value: "tab", label: "Tab" },
            ],
          },
        ],
        actions: [
          { id: "format", command: "format", label: zh ? "格式化" : "Format" },
        ],
      },
    ],
  };
}

export async function runCommand(command, input = {}) {
  if (command !== "format") throw new Error("Unknown command");
  try {
    return { text: await formatSource(input) };
  } catch (error) {
    const zh = String(input._locale ?? "").startsWith("zh");
    return {
      error: true,
      title: zh ? "格式化失败" : "Formatting failed",
      text: String(error.message || error).slice(0, 4000),
    };
  }
}

function start() {
  const write = (payload) =>
    process.stdout.write(JSON.stringify(payload) + "\n");
  const lines = readline.createInterface({ input: process.stdin });
  // Serialize requests because WASM formatter instances hold mutable configuration.
  let queue = Promise.resolve();
  lines.on("line", (line) => {
    queue = queue.then(async () => {
      if (!line.trim()) return;
      let message;
      try {
        message = JSON.parse(line);
      } catch {
        write({
          jsonrpc: "2.0",
          id: null,
          error: { code: -32700, message: "Invalid JSON" },
        });
        return;
      }
      if (!message || typeof message !== "object" || Array.isArray(message)) {
        write({
          jsonrpc: "2.0",
          id: null,
          error: { code: -32600, message: "Invalid request" },
        });
        return;
      }
      const { id, method, params = {} } = message;
      if (id === undefined) return;
      try {
        let result;
        if (method === "initialize") result = { ok: true };
        else if (method === "view.render" && params.view === "main")
          result = renderView(params.locale);
        else if (method === "command.run")
          result = await runCommand(params.command, params.input ?? {});
        else if (method === "shutdown") {
          write({ jsonrpc: "2.0", id, result: null });
          process.exit(0);
        } else {
          write({
            jsonrpc: "2.0",
            id,
            error: { code: -32601, message: "Unknown method" },
          });
          return;
        }
        write({ jsonrpc: "2.0", id, result });
      } catch (error) {
        write({
          jsonrpc: "2.0",
          id,
          error: { code: -32602, message: String(error.message || error) },
        });
      }
    });
  });
}

if (
  process.argv[1] &&
  realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1])
)
  start();
