# AC5 — 网页游戏题型、原创与未复用

订单 AC5 原文：“题目属于本单指定题型，不与本系列其他单重复。” 指定题型为**网页游戏题**：可玩的网页游戏，有明确规则、胜负或得分、至少一个完整关卡。

## 题型满足证据

| 要求 | 实际实现 | 入口/证据 |
|---|---|---|
| 可玩网页游戏、代码渲染 | 原生 Canvas 2D 棋盘/光路，HTML/CSS/JS ES Modules，Vite 构建为静态站点 | `03-game/src/main.js` 调用 `getContext('2d')`；`renderer.js` 程序化绘制；`screenshots/01`–`05`；`tests/e2e/game.spec.js` |
| 明确规则 | 三色同色点亮、异色不点、平镜反射、棱镜主光直行+四向分支、岩石/光源吸收、循环终止、潮位上限、失败冻结 | `03-game/README.md` 规则 1–7；`index.html` 规则 dialog；`engine.js`、`session.js`；`tests/unit/engine.test.js` |
| 胜负或得分 | won/failed 状态；S/A/B 评级；得分 100×亮灯+20×剩余潮位−5×撤销；潮位耗尽失败；最佳记录 | `game/scoring.js`、`session.js`；E2E S 级 380、失败/撤销/重开；`04-rubric/checklist.md` F07/F08/Q04–Q06 |
| 至少一个完整关卡 | 实为 **3 章 12 关**（9×9/10×10/11×11 各 4 关，每关完整可解，par=3…12，S/A/B 三档可达），从 1-1「初光」到 3-4「折光潮汐」 | `03-game/src/data/levels.json`；`tools/rating-witness.mjs` 12 行；BFS+独立枚举+见证测试 `tests/unit/levels.test.js`；地图截图 `screenshots/03` |
| 文档/素材/成品/rubric 交付 | 四部分闭环 | `06-proof/ac1-task-package.md`、`logs/verify-pack.log` |

`python tools/audit_origin.py` 实测（`logs/audit-origin.log`）输出 `genre=web_game levels=12 reused=0`，并校验：Canvas/程序化渲染信号、规则/分束/计分/won-failed 信号、Web Audio 振荡器合成、localStorage、12 关布局唯一、运行期源码无远程 URL/网络 API/外链子资源、游戏目录无外部图片/音频媒体、7 个本地字体子集、6 对原创参考图、至少 10 条原创 CC-BY 记录且零第三方创意资产登记。

## 原创来源与复用边界

- 本包是 8225 新作，未读取/复用同系列其他订单的美术、关卡、代码、文案或证据；订单概念《折光潮汐》由本单设计。
- 关卡由 `tools/author-levels.mjs` 的作者蓝图（每关尺寸、源/灯/岩/镜/棱镜规模与种子）+ 固定基准种子 20261223 确定性搜盘 + BFS 校验生成并固化；`levels@v1` 12 布局两两不同，`02-materials` 与运行时副本字节一致。不是纯手工摆盘，见 `06-proof/ac2-runnable.md` 与 `REVIEW.md`。
- 参考图六张由 `tools/build-materials.mjs` 内嵌的原创 SVG 生成本地字形，再用 Playwright Chromium 渲染 PNG；没有外部素材库/图库/AI 生成图；`build-materials.mjs` 与 12 个 SVG/PNG 均在 manifest。
- 游戏渲染与声音无外部美术、音频采样：`favicon.svg` 为手写本地 SVG；音频用 `createOscillator` 合成。唯一第三方分发内容为 7 个 OFL 字体的 woff2，其授权与上游可追溯。
- `reused=0` 是**包内可检测的第三方创意资产复用为零**，不是对全球作品相似性的法律保证；`audit_origin.py` 是来源一致性审计，不等同于法律尽调。

## 与同系列不重复的声明

本题包的题目、规则、关卡数据、中文叙述、视觉素材、代码与测试均为本次新建；未使用同系列其他订单的成果，也未把其他订单的题面/素材换名交付。本声明与 git 初始提交、SHA-256 清单一起构成可追溯交付记录。