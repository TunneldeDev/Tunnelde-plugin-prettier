import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, readFile, mkdir, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { spawn } from "node:child_process";
import readline from "node:readline";
import { packagePlugin, inspectArchive } from "@tunnelde/plugin-sdk/tools";
import { languages } from "../src/languages.mjs";
import { samples } from "./samples.mjs";

test(
  "packaged plugin formats every supported language over stdio without installed dependencies",
  { timeout: 60000 },
  async () => {
    const directory = await mkdtemp(join(tmpdir(), "tunnelde-prettier-test-"));
    let child;
    try {
      const entry = await packagePlugin({
        root: process.cwd(),
        output: join(directory, "assets"),
      });
      const bytes = await readFile(
        join(directory, "assets", `prettier-${entry.version}.zip`),
      );
      const files = inspectArchive(bytes);
      const manifest = JSON.parse(files.get("tunnelde-plugin.json").toString());
      assert.equal(manifest.localization.locales["zh-CN"].configuration.groups.general.title, "通用");
      assert.equal(Object.keys(manifest.localization.locales).length, 9);
      const format = manifest.commands.find((command) => command.id === "format");
      assert.deepEqual(format.keybindings, ["Alt+Shift+F"]);
      assert.deepEqual(format.macKeybindings ?? format.keybindings, ["Alt+Shift+F"]);
      assert.ok(files.has("index.mjs"));
      assert.ok([...files.keys()].some((name) => name.startsWith("licenses/")));
      assert.ok(
        [...files.keys()].every(
          (name) => !name.includes("node_modules") && !name.includes(".node"),
        ),
      );
      const installed = join(directory, "installed");
      for (const [name, content] of files) {
        const path = join(installed, name);
        await mkdir(dirname(path), { recursive: true });
        await writeFile(path, content);
      }
      child = spawn(process.execPath, [join(installed, "index.mjs")], {
        cwd: installed,
        stdio: ["pipe", "pipe", "pipe"],
        env: { ...process.env, NODE_PATH: "" },
      });
      let stderr = "";
      child.stderr.on("data", (chunk) => {
        stderr += chunk;
      });
      const waiting = new Map();
      let nextId = 0;
      let settings = Object.fromEntries(
        JSON.parse(
          files.get("tunnelde-plugin.json").toString(),
        ).configuration.fields.map((field) => [field.id, field.default]),
      );
      let configurationStatus = "ready";
      const hostCalls = [];
      let settingsAvailable = true;
      readline.createInterface({ input: child.stdout }).on("line", (line) => {
        let response;
        try {
          response = JSON.parse(line);
        } catch {
          assert.fail(`Non-protocol stdout: ${line}`);
        }
        if (response.method) {
          hostCalls.push(response.method);
          const result =
            response.method === "api.describe"
              ? {
                  methods: settingsAvailable
                    ? [{ name: "configuration.snapshot" }]
                    : [],
                }
              : { status: configurationStatus, values: settings };
          child.stdin.write(
            JSON.stringify({ jsonrpc: "2.0", id: response.id, result }) + "\n",
          );
          return;
        }
        waiting.get(response.id)?.(response);
        waiting.delete(response.id);
      });
      const call = (method, params) =>
        new Promise((resolve, reject) => {
          const id = ++nextId;
          const timeout = setTimeout(
            () => reject(new Error(`No reply for ${method}: ${stderr}`)),
            10000,
          );
          waiting.set(id, (response) => {
            clearTimeout(timeout);
            resolve(response);
          });
          child.stdin.write(
            JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n",
          );
        });
      assert.deepEqual((await call("initialize", {})).result, { ok: true });
      assert.equal(
        (await call("view.render", { view: "main", locale: "zh-CN" })).result
          .title,
        entry.name,
      );
      for (const language of languages) {
        const response = await call("command.run", {
          command: "format",
          input: {
            source: samples[language.id],
            document: { name: `sample.${language.extensions[0]}` },
          },
        });
        assert.equal(response.error, undefined, JSON.stringify(response));
        assert.equal(
          response.result.error,
          undefined,
          `${language.name}: ${response.result.text}`,
        );
        assert.notEqual(response.result.text, samples[language.id]);
      }
      const broken = await call("command.run", {
        command: "format",
        input: { source: "def f(:", document: { name: "x.py" } },
      });
      assert.equal(broken.result.error, true);
      const recovery = await call("command.run", {
        command: "format",
        input: { source: "let x=1", document: { name: "x.ts" } },
      });
      assert.equal(recovery.result.text, "let x = 1;\n");
      settings = {
        ...settings,
        semi: false,
        singleQuote: true,
        arrowParens: "avoid",
      };
      const changed = await call("command.run", {
        command: "format",
        input: {
          source: 'const hello=(name)=>{return "hi "+name;}',
          document: { name: "x.js" },
        },
      });
      assert.equal(
        changed.result.text,
        "const hello = name => {\n  return 'hi ' + name\n}\n",
      );
      assert.ok(hostCalls.includes("configuration.snapshot"));
      configurationStatus = "incompatible";
      const incompatible = await call("command.run", {
        command: "format",
        input: { source: "let x=1", document: { name: "x.ts" } },
      });
      assert.match(incompatible.error.message, /Review Prettier configuration/);
      configurationStatus = "ready";
      settingsAvailable = false;
      await call("initialize", {});
      const callsBeforeLegacy = hostCalls.length;
      const legacy = await call("command.run", {
        command: "format",
        input: { source: "let x=1", document: { name: "x.js" } },
      });
      assert.equal(legacy.result.text, "let x = 1;\n");
      assert.equal(hostCalls.length, callsBeforeLegacy);
      assert.equal((await call("missing", {})).error.code, -32000);
      assert.equal((await call("shutdown", {})).result, null);
      assert.equal(stderr, "");
    } finally {
      child?.kill();
      await rm(directory, { recursive: true, force: true });
    }
  },
);
