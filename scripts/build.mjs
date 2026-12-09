import { build } from "esbuild";
import { cp, mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { createRequire } from "node:module";
import { extensions } from "../src/languages.mjs";
const require = createRequire(import.meta.url);
const root = resolve(import.meta.dirname, "..");
await build({
  entryPoints: [join(root, "src/index.mjs")],
  outfile: join(root, "index.mjs"),
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node22",
  legalComments: "eof",
  banner: {
    js: 'import { createRequire as __createRequire } from "node:module"; const require = __createRequire(import.meta.url);',
  },
  plugins: [
    {
      name: "prettier-standalone",
      setup(builder) {
        builder.onResolve({ filter: /^prettier$/ }, () => ({
          path: require.resolve("prettier/standalone"),
        }));
      },
    },
  ],
});
await mkdir(join(root, "engines"), { recursive: true });
await mkdir(join(root, "licenses"), { recursive: true });
await writeFile(join(root, "engines/package.json"), '{"type":"module"}\n');
for (const name of ["ruff", "stylua", "toml"]) {
  const source = dirname(require.resolve(`@dprint/${name}`));
  await cp(join(source, "plugin.wasm"), join(root, `engines/${name}.wasm`));
}
for (const name of ["clang-format", "gofmt", "shfmt", "mago_fmt"]) {
  const source = dirname(require.resolve(`@wasm-fmt/${name}/package.json`));
  const target = join(root, "engines", name);
  await mkdir(target, { recursive: true });
  for (const file of await readdir(source)) {
    if (
      file.endsWith(".js") ||
      (file.endsWith(".wasm") && !file.includes("-cli"))
    )
      await cp(join(source, file), join(target, file));
  }
}
// Retain the license notices for bundled packages and their transitive dependencies.
async function collectLicenses(directory) {
  for (const item of await readdir(directory, { withFileTypes: true })) {
    if (!item.isDirectory()) continue;
    const path = join(directory, item.name);
    if (item.name.startsWith("@") || item.name === "node_modules") {
      await collectLicenses(path);
      continue;
    }
    let pkg;
    try {
      pkg = JSON.parse(await readFile(join(path, "package.json"), "utf8"));
    } catch {
      continue;
    }
    for (const file of await readdir(path)) {
      if (/^(license|licence|notice|copying)(\.|$)/i.test(file))
        await cp(
          join(path, file),
          join(root, "licenses", `${pkg.name.replaceAll("/", "__")}--${file}`),
        );
    }
    if ((await readdir(path)).includes("node_modules"))
      await collectLicenses(join(path, "node_modules"));
  }
}
await collectLicenses(join(root, "node_modules"));
await cp(join(root, "third-party"), join(root, "licenses"), {
  recursive: true,
});
const manifest = JSON.parse(
  await readFile(join(root, "tunnelde-plugin.json"), "utf8"),
);
manifest.commands[0].editor.extensions = extensions;
await writeFile(
  join(root, "tunnelde-plugin.json"),
  JSON.stringify(manifest, null, 2) + "\n",
);
console.log(`Built ${manifest.name} with ${extensions.length} file extensions`);
