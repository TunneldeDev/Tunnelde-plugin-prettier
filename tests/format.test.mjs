import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { runCommand, renderView } from "../index.mjs";
import { languages, extensions } from "../src/languages.mjs";
import { samples } from "./samples.mjs";

for (const language of languages) {
  for (const extension of language.extensions) {
    test(`formats and stabilizes .${extension} using ${language.name}`, async () => {
      const input = {
        source: samples[language.id],
        document: { name: `sample.${extension}` },
        indent: "2",
      };
      const output = await runCommand("format", input);
      assert.equal(output.error, undefined, output.text);
      assert.ok(output.text.trim());
      assert.notEqual(output.text, input.source);
      assert.deepEqual(
        await runCommand("format", { ...input, source: output.text }),
        output,
      );
    });
  }
}

test("declares precisely the implemented extensions and editor permissions", async () => {
  const manifest = JSON.parse(
    await readFile(new URL("../tunnelde-plugin.json", import.meta.url)),
  );
  assert.deepEqual(manifest.commands[0].editor, { extensions, format: true });
  assert.deepEqual(manifest.permissions, ["editor.read", "editor.write"]);
  assert.equal(new Set(extensions).size, extensions.length);
  assert.equal(renderView("en").blocks[0].type, "form");
  assert.equal(renderView("en").blocks[0].actions[0].command, "format");
  const choices = renderView("zh-CN").blocks[0].fields.find(
    (field) => field.id === "language",
  ).options;
  assert.deepEqual(
    choices.map((choice) => choice.value),
    languages.map((language) => language.id),
  );
});

test("editor filename determines the language and accepts uppercase Windows paths", async () => {
  const result = await runCommand("format", {
    source: '{"x":1}',
    language: "python",
    document: { path: "C:\\work\\FILE.JSON" },
  });
  assert.equal(result.text, '{ "x": 1 }\n');
});

test("preserves CRLF, a leading BOM and numeric precision", async () => {
  const result = await runCommand("format", {
    source: '\uFEFF{\r\n"x":900719925474099312345\r\n}\r\n',
    document: { name: "x.json" },
  });
  assert.equal(result.text, '\uFEFF{\r\n  "x": 900719925474099312345\r\n}\r\n');
});

test("honors editor indentation and keeps Python standard indentation", async () => {
  const js = await runCommand("format", {
    source: "if(true){foo()}",
    indent: "4",
  });
  assert.match(js.text, /\n {4}foo/);
  const tabs = await runCommand("format", {
    source: "if(true){foo()}",
    indent: "tab",
  });
  assert.match(tabs.text, /\n\tfoo/);
  const python = await runCommand("format", {
    source: samples.python,
    language: "python",
    indent: "2",
  });
  assert.match(python.text, /\n {4}return/);
});

test("formats embedded JavaScript and CSS in Vue files", async () => {
  const result = await runCommand("format", {
    source:
      "<template><div/></template><script>const x={a:1}</script><style>.x{color:red}</style>",
    document: { name: "test.vue" },
  });
  assert.equal(result.error, undefined, result.text);
  assert.match(result.text, /const x = \{ a: 1 \};/);
  assert.match(result.text, /color: red;/);
});

for (const [extension, source] of [
  ["js", "const = ;"],
  ["json", '{"x":}'],
  ["py", "def f(:\n pass"],
  ["lua", "local ="],
  ["go", "package"],
  ["php", "<?php function ("],
  ["toml", "x = ["],
]) {
  test(`returns an error for invalid ${extension} without a replacement result`, async () => {
    const input = {
      source,
      document: { name: `bad.${extension}` },
      _locale: "zh-CN",
    };
    const result = await runCommand("format", input);
    assert.equal(result.error, true);
    assert.equal(result.title, "格式化失败");
    assert.ok(result.text);
    assert.equal(input.source, source);
  });
}

test("rejects unsupported extensions and oversized documents", async () => {
  for (const input of [
    { source: "fn main() {}", document: { name: "x.rs" } },
    { source: "a".repeat(128 * 1024 + 1) },
    { source: "汉".repeat(44000) },
    { source: 42 },
  ]) {
    assert.equal((await runCommand("format", input)).error, true);
  }
  await assert.rejects(runCommand("unknown", {}), /Unknown command/);
});
