export const languages = [
  {
    id: "javascript",
    name: "JavaScript / JSX",
    extensions: ["js", "jsx", "mjs", "cjs"],
    parser: "babel",
  },
  {
    id: "typescript",
    name: "TypeScript / TSX",
    extensions: ["ts", "tsx", "mts", "cts"],
    parser: "typescript",
  },
  {
    id: "json",
    name: "JSON / JSONC",
    extensions: ["json", "jsonc", "jsonld", "ipynb"],
    parser: "json",
  },
  { id: "json5", name: "JSON5", extensions: ["json5"], parser: "json5" },
  { id: "html", name: "HTML", extensions: ["html", "htm"], parser: "html" },
  { id: "vue", name: "Vue", extensions: ["vue"], parser: "vue" },
  { id: "css", name: "CSS", extensions: ["css"], parser: "css" },
  { id: "scss", name: "SCSS", extensions: ["scss"], parser: "scss" },
  { id: "less", name: "Less", extensions: ["less"], parser: "less" },
  {
    id: "markdown",
    name: "Markdown",
    extensions: ["md", "markdown"],
    parser: "markdown",
  },
  { id: "mdx", name: "MDX", extensions: ["mdx"], parser: "mdx" },
  { id: "yaml", name: "YAML", extensions: ["yaml", "yml"], parser: "yaml" },
  {
    id: "graphql",
    name: "GraphQL",
    extensions: ["graphql", "gql"],
    parser: "graphql",
  },
  {
    id: "handlebars",
    name: "Handlebars",
    extensions: ["hbs", "handlebars"],
    parser: "glimmer",
  },
  { id: "svelte", name: "Svelte", extensions: ["svelte"], parser: "svelte" },
  { id: "sql", name: "SQL", extensions: ["sql"], parser: "sql" },
  { id: "toml", name: "TOML", extensions: ["toml"], engine: "toml" },
  {
    id: "python",
    name: "Python",
    extensions: ["py", "pyi", "pyw"],
    engine: "ruff",
  },
  {
    id: "lua",
    name: "Lua / Luau",
    extensions: ["lua", "luau"],
    engine: "stylua",
  },
  {
    id: "c",
    name: "C / C++",
    extensions: [
      "c",
      "h",
      "cc",
      "hh",
      "cpp",
      "hpp",
      "cxx",
      "hxx",
      "ipp",
      "inl",
    ],
    engine: "clang-format",
  },
  { id: "java", name: "Java", extensions: ["java"], engine: "clang-format" },
  { id: "csharp", name: "C#", extensions: ["cs"], engine: "clang-format" },
  {
    id: "objc",
    name: "Objective-C / Objective-C++",
    extensions: ["m", "mm"],
    engine: "clang-format",
  },
  {
    id: "protobuf",
    name: "Protocol Buffers",
    extensions: ["proto"],
    engine: "clang-format",
  },
  { id: "go", name: "Go", extensions: ["go"], engine: "gofmt" },
  {
    id: "shell",
    name: "Shell / Bash",
    extensions: ["sh", "bash"],
    engine: "shfmt",
  },
  { id: "php", name: "PHP", extensions: ["php", "phtml"], engine: "mago_fmt" },
];

export const extensions = languages.flatMap((language) => language.extensions);

export function resolveLanguage(input) {
  if (input.document) {
    const name = String(input.document.name || input.document.path || "")
      .split(/[\\/]/)
      .at(-1);
    const extension = name.split(".").at(-1).toLowerCase();
    const language = languages.find((candidate) =>
      candidate.extensions.includes(extension),
    );
    if (!language) throw new Error(`Unsupported file extension: ${name}`);
    return { language, filename: name };
  }
  const language = languages.find(
    (candidate) => candidate.id === (input.language || "javascript"),
  );
  if (!language) throw new Error("Unsupported language");
  return { language, filename: `input.${language.extensions[0]}` };
}
