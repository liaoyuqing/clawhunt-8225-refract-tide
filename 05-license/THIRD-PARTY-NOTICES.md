# 第三方组件与字体声明

本包不包含第三方图片、音效采样、游戏代码或模板。仅有的第三方分发内容为仓库内嵌的拉丁字形子集字体；其余为通过锁定文件安装的开发/测试工具，不随 `dist` 嵌入应用逻辑。

## 字体（随 `03-game` 分发）

| 资产 | 版本/来源 | 许可证 | 仓库内许可证文本 |
|---|---|---|---|
| Fraunces 400/600/700, latin woff2 | `@fontsource/fraunces@5.3.2`（npm），上游 The Fraunces Project Authors | SIL Open Font License 1.1 | `03-game/src/assets/fonts/Fraunces-OFL.txt` |
| Outfit 400/500/600/700, latin woff2 | `@fontsource/outfit@5.3.1`（npm），上游 The Outfit Project Authors | SIL Open Font License 1.1 | `03-game/src/assets/fonts/Outfit-OFL.txt` |

字体文件由 npm 分发包中的 latin woff2 原样取出，未修改字形，未单独出售字体。OFL 允许使用、嵌入、研究、复制、合并、修改与再分发；带 4 个保留字体名（Reserved Font Name）的修改版若使用保留名需遵守 OFL 第 3–5 条。版权行见许可证文本首行。

## 开发与测试工具（不随 dist 分发；由 package-lock.json 锁定）

| 包 | 版本 | 许可证 | 许可证文本副本 | 用途 |
|---|---|---|---|---|
| Vite | 6.4.1 | MIT | `05-license/licenses/vite-LICENSE.md` | 本地开发、生产构建与预览 |
| Vitest | 3.2.4 | MIT | `05-license/licenses/vitest-LICENSE.md` | 单元测试 |
| @playwright/test / playwright-core | 1.66.1 | Apache-2.0 | `05-license/licenses/playwright-LICENSE.txt` | 真实 Chromium 端到端测试与参考图 PNG 渲染 |

`package-lock.json` 记录了上述工具的全部传递依赖与精确版本；`node_modules/` 不提交到仓库。字体的 npm 打包方 @fontsource 仅作为取得原始字体文件的渠道，实际使用以 OFL 字体许可证为准。上述许可允许使用、复制、修改与分发（MIT/Apache-2.0）；如需再分发工具本身，请保留对应版权与许可声明。

## 许可登记与哈希

- `asset-register.csv`：逐项资产、来源、版本、作者、许可证、是否允许训练与改写、哈希或清单引用。
- `sha256.txt`：对源代码、素材、文档、测试、工具、静态截图等文件（不含自身、登记表、依赖目录、构建产物与可复跑的运行日志）计算的 SHA-256。
- `tools/audit_license.py` 验证登记字段、训练/改授权限、文件存在与哈希、许可文本副本及 manifest 引用。