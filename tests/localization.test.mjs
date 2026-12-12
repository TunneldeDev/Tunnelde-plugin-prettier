import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const manifest = JSON.parse(
  await readFile(new URL("../tunnelde-plugin.json", import.meta.url), "utf8"),
);
const locales = [
  "zh-CN",
  "zh-TW",
  "ja-JP",
  "ko-KR",
  "de-DE",
  "fr-FR",
  "es-ES",
  "pt-BR",
  "ru-RU",
];

test("configuration translations cover every supported locale group field and enum choice", () => {
  assert.equal(manifest.localization.version, 1);
  assert.deepEqual(
    Object.keys(manifest.localization.locales).sort(),
    [...locales].sort(),
  );
  for (const locale of locales) {
    const translated = manifest.localization.locales[locale].configuration;
    assert.deepEqual(
      Object.keys(translated.groups).sort(),
      manifest.configuration.groups.map((group) => group.id).sort(),
    );
    assert.deepEqual(
      Object.keys(translated.fields).sort(),
      manifest.configuration.fields.map((field) => field.id).sort(),
    );
    for (const group of Object.values(translated.groups))
      assert.ok(group.title.trim());
    for (const field of manifest.configuration.fields) {
      const label = translated.fields[field.id];
      assert.ok(label.title.trim() && [...label.title].length <= 120);
      assert.ok(
        label.description.trim() && [...label.description].length <= 512,
      );
      assert.notEqual(
        label.description,
        field.description,
        `${locale}/${field.id} uses translated explanatory text`,
      );
      if (field.schema.enum) {
        assert.deepEqual(
          Object.keys(label.enumLabels).sort(),
          [...field.schema.enum].sort(),
        );
        for (const text of Object.values(label.enumLabels))
          assert.ok(text.trim() && [...text].length <= 120);
      }
    }
  }
});

test("Chinese settings use localized titles and preserve original canonical values", () => {
  const chinese = manifest.localization.locales["zh-CN"].configuration;
  assert.equal(chinese.groups.general.title, "通用");
  assert.equal(chinese.fields.indentation.title, "缩进方式");
  assert.equal(chinese.fields.indentation.enumLabels.editor, "遵循编辑器");
  const indentation = manifest.configuration.fields.find(
    (field) => field.id === "indentation",
  );
  assert.equal(indentation.default, "editor");
  assert.deepEqual(indentation.schema.enum, ["editor", "spaces", "tabs"]);
  assert.equal(manifest.configuration.version, 1);
});
