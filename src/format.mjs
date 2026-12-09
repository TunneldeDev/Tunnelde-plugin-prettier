import { readFile } from "node:fs/promises";
import { createFromBuffer } from "@dprint/formatter";
import * as prettier from "prettier/standalone";
import * as babel from "prettier/plugins/babel";
import * as estree from "prettier/plugins/estree";
import * as typescript from "prettier/plugins/typescript";
import * as html from "prettier/plugins/html";
import * as postcss from "prettier/plugins/postcss";
import * as markdown from "prettier/plugins/markdown";
import * as yaml from "prettier/plugins/yaml";
import * as graphql from "prettier/plugins/graphql";
import * as glimmer from "prettier/plugins/glimmer";
import * as angular from "prettier/plugins/angular";
import * as svelte from "prettier-plugin-svelte/browser";
import sql from "prettier-plugin-sql";
import { defaultSettings } from "./settings.mjs";
import { resolveLanguage } from "./languages.mjs";

const plugins = [
  babel,
  estree,
  typescript,
  html,
  postcss,
  markdown,
  yaml,
  graphql,
  glimmer,
  angular,
  svelte,
  sql,
];
const engines = new Map();
const modules = {
  "clang-format": "clang-format/clang-format-node.js",
  gofmt: "gofmt/gofmt_node.js",
  shfmt: "shfmt/shfmt_node.js",
  mago_fmt: "mago_fmt/mago_fmt_node.js",
};

async function loadEngine(name) {
  if (!engines.has(name)) {
    const pending = ["ruff", "stylua", "toml"].includes(name)
      ? readFile(new URL(`./engines/${name}.wasm`, import.meta.url)).then(
          createFromBuffer,
        )
      : import(new URL(`./engines/${modules[name]}`, import.meta.url).href);
    engines.set(name, pending);
    pending.catch(() => engines.delete(name));
  }
  return engines.get(name);
}

export async function formatSource(input, settings = {}) {
  const options = { ...defaultSettings, ...settings };
  const source = input.source ?? "";
  if (typeof source !== "string") throw new Error("Source must be text");
  if (Buffer.byteLength(source, "utf8") > 128 * 1024)
    throw new Error("Document exceeds the 128 KiB editor limit");
  const { language, filename } = resolveLanguage(input);
  const useTabs =
    options.indentation === "editor"
      ? input.indent === "tab"
      : options.indentation === "tabs";
  const tabWidth =
    options.indentation !== "editor"
      ? options.tabWidth
      : /^[1-8]$/.test(String(input.indent))
        ? Number(input.indent)
        : 2;
  const ending = source.includes("\r\n")
    ? "\r\n"
    : source.includes("\r") && !source.includes("\n")
      ? "\r"
      : "\n";
  const text = source.replace(/^\uFEFF/, "").replace(/\r\n|\r/g, "\n");
  let output;
  if (language.parser) {
    output = await prettier.format(text, {
      parser: language.parser,
      filepath: filename,
      plugins,
      tabWidth,
      useTabs,
      printWidth: options.printWidth,
      semi: options.semi,
      singleQuote: options.singleQuote,
      jsxSingleQuote: options.jsxSingleQuote,
      bracketSpacing: options.bracketSpacing,
      bracketSameLine: options.bracketSameLine,
      trailingComma: options.trailingComma,
      arrowParens: options.arrowParens,
      quoteProps: options.quoteProps,
      proseWrap: options.proseWrap,
      htmlWhitespaceSensitivity: options.htmlWhitespaceSensitivity,
      endOfLine: "lf",
      embeddedLanguageFormatting: "auto",
    });
  } else {
    const engine = await loadEngine(language.engine);
    if (["ruff", "stylua", "toml"].includes(language.engine)) {
      // Ruff follows Python's four-space indentation. StyLua follows the editor setting.
      engine.setConfig(
        {
          lineWidth:
            language.engine === "ruff"
              ? options.pythonLineWidth
              : options.printWidth,
          indentWidth: language.engine === "ruff" ? 4 : tabWidth,
          useTabs: language.engine === "ruff" ? false : useTabs,
          newLineKind: "lf",
        },
        {},
      );
      const diagnostics = engine.getConfigDiagnostics();
      if (diagnostics.length)
        throw new Error(diagnostics.map((item) => item.message).join("\n"));
      output = engine.formatText({ filePath: filename, fileText: text });
    } else if (language.engine === "clang-format") {
      output = engine.format(
        text,
        filename,
        `{BasedOnStyle: LLVM, IndentWidth: ${tabWidth}, TabWidth: ${tabWidth}, UseTab: ${useTabs ? "Always" : "Never"}, ColumnLimit: ${options.printWidth}}`,
      );
    } else if (language.engine === "shfmt") {
      output = engine.format(text, filename, {
        indent: useTabs ? 0 : tabWidth,
      });
    } else if (language.engine === "mago_fmt") {
      output = engine.format(text, filename);
    } else {
      output = engine.format(text);
    }
  }
  output =
    (source.startsWith("\uFEFF") ? "\uFEFF" : "") +
    output.replace(/\r\n|\r/g, "\n").replaceAll("\n", ending);
  if (Buffer.byteLength(output, "utf8") > 128 * 1024)
    throw new Error("Formatted document exceeds the 128 KiB editor limit");
  return output;
}
