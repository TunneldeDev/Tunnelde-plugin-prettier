# Prettier - Code Formatter

Format code inside Tunnelde or paste code into the plugin's tool view. All formatting runs locally with engines included in the plugin archive.

## Use

Install **Prettier - Code Formatter** from the Tunnelde marketplace. Open a supported file and choose **Format document** in the editor toolbar, or find **Format code** with F1. The default shortcut is `Alt+Shift+F` (Option+Shift+F on macOS). Check Settings → Keyboard Shortcuts if a binding conflicts.

The editor receives an undoable buffer edit. Save the document when ready. Invalid input returns an error and preserves the editor contents. Tunnelde limits each document to 128 KiB UTF-8 for formatter commands.

The plugin tool view lets you choose a language, paste code and format it. Editor commands infer the language from the file extension.

## Supported languages

| Engine           | Formats                                                                                                                    |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Prettier         | JavaScript, JSX, TypeScript, TSX, JSON, JSONC, JSON5, HTML, Vue, CSS, SCSS, Less, Markdown, MDX, YAML, GraphQL, Handlebars |
| Prettier plugins | Svelte, SQL                                                                                                                |
| Ruff             | Python (`py`, `pyi`, `pyw`)                                                                                                |
| StyLua           | Lua, Luau                                                                                                                  |
| dprint TOML      | TOML                                                                                                                       |
| clang-format     | C, C++, Java, C#, Objective-C, Objective-C++, Protocol Buffers                                                             |
| gofmt            | Go                                                                                                                         |
| shfmt            | Shell, Bash                                                                                                                |
| Mago             | PHP                                                                                                                        |

The editor's indentation width is used where the engine supports it. Python uses Ruff's four-space indentation, Go uses gofmt's standard tabs and PHP uses Mago's defaults. Existing CRLF/LF line endings and a leading Unicode BOM are preserved. Formatters generally add a final newline.

Settings → Plugins → Prettier - Code Formatter provides General, JavaScript & Web and Python groups. Configuration titles, descriptions and option labels follow the application language on hosts supporting localized manifest metadata, including Simplified and Traditional Chinese, Japanese, Korean, German, French, Spanish, Brazilian Portuguese and Russian. Older hosts use the English labels. Change line width, indentation, quotes, semicolons, trailing commas, bracket spacing and other style options, then click Save. Saved settings apply on the next format operation, including when the plugin is already running. Python has a separate line-width setting. Go and PHP retain their engine defaults. Older hosts without the configuration API use bundled defaults. Project formatter configuration and additional project plugins are unsupported. Rust, Kotlin, Swift, Ruby and other unlisted languages are unsupported. C-family formatting uses clang-format's parsing and validation behavior.

Requires Tunnelde 0.29.0-beta.2 or later and Node.js 22 or later. The archive contains JavaScript and WebAssembly engines for macOS, Windows and Linux. No Python, Lua or native formatter installation is required.

## 中文

在市场安装 **Prettier - Code Formatter** 后，打开支持的代码文件，点击编辑器的“格式化文档”，或按 F1 查找 **Format code**。默认快捷键为 `Alt+Shift+F`，macOS 使用 Option+Shift+F。快捷键冲突可在设置中调整。

支持 JS、TS、Python、Lua、JSON，以及上表列出的 Web、配置和系统语言。也可在插件工具页选择语言并粘贴代码。所有引擎随包提供，格式化在本地完成。

格式化结果进入未保存的编辑缓冲区，可一步撤销，确认后自行保存。语法错误会保留原文。单文档上限为 128 KiB UTF-8。保留 CRLF/LF 换行和开头的 BOM。Python 使用四空格，Go 使用标准制表符，PHP 使用 Mago 默认缩进，其余引擎尽可能遵循编辑器缩进宽度。

支持清单本地化的宿主会按程序语言显示配置标题、说明和选项，覆盖简繁中文、日语、韩语、德语、法语、西班牙语、巴西葡萄牙语和俄语。旧版宿主使用英文标签。

在“设置 → 插件 → Prettier - Code Formatter”中修改通用、JavaScript & Web 和 Python 分组的行宽、缩进、引号、分号、尾逗号、括号空格等选项，点击“保存”后，下次格式化立即生效。Python 行宽单独设置，Go 和 PHP 保留各自引擎默认样式。旧版宿主若没有配置 API，则使用默认设置。暂不读取项目格式化配置或项目插件。暂不支持 Rust、Kotlin、Swift、Ruby 及支持表外的语言。

## Development

Use Node.js 22 or 24. Run `npm ci --ignore-scripts`, `npm run verify` and `npm run package`. CI validates both Node versions, exercises the editor protocol and runs the packaged plugin after extraction without installed dependencies. Immutable tagged releases publish the archive, marketplace metadata and SHA256SUMS.

Licensed under GPL-3.0-only. Bundled third-party license notices are included in `licenses/`.
