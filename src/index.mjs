import process from "node:process";
import { realpathSync } from "node:fs";
import { createPlugin } from "@tunnelde/plugin-sdk/tunnelde-plugin.mjs";
import { readSettings } from "./settings.mjs";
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

export async function runCommand(command, input = {}, settings = {}) {
  if (command !== "format") throw new Error("Unknown command");
  try {
    return { text: await formatSource(input, settings) };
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
  let supportsSettings = false;
  let queue = Promise.resolve();
  createPlugin({
    async initialize(_params, host) {
      const api = await host.describe();
      supportsSettings = api.methods.some(
        (method) => method.name === "configuration.snapshot",
      );
      return { ok: true };
    },
    render(view, locale) {
      if (view !== "main") throw new Error("Unknown view");
      return renderView(locale);
    },
    run(command, input, host) {
      const next = queue.then(async () => {
        const settings = supportsSettings ? await readSettings(host) : {};
        return runCommand(command, input, settings);
      });
      queue = next.catch(() => {});
      return next;
    },
  });
}

if (
  process.argv[1] &&
  realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1])
)
  start();
