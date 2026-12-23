# AC2 — 参考成品可在干净环境启动运行，与需求逐条对应

订单 AC2 原文：“参考成品按说明能在干净环境启动并运行，与原始需求逐条对应，达到可交付水准。”

## 环境与安装

- 本机实测：Windows；Node **v22.22.2**、npm **11.12.1**（`.nvmrc` 固定 20，`engines.node >= 20`）；Python **3.11.9**（审计，仅标准库）；Playwright 缓存 **chromium-1260**。
- 运行时为纯静态 SPA：无后端、数据库、外部账号、环境变量、密钥、运行时网络或 Docker 需求；无运行时 npm 依赖。安装仅从 `package-lock.json` 还原开发/测试依赖。
- 干净复跑顺序：`npm ci --no-audit --no-fund` → `npm run build` → `npm test` → `npm run test:e2e` → `npm run serve`（本地预览端口 4173）或 `npm run dev`（本地开发端口 5173）。E2E 若缺浏览器，先 `npx playwright install chromium`。

## 实际命令与结果（日志在 `logs/`，EXIT 取自真实进程）

| 步骤 | 命令 | 实测输出摘要 | EXIT | 日志 |
|---|---|---|---|---|
| 锁定安装 | `npm ci --no-audit --no-fund` | added 56 packages in 2s | 0 | `logs/npm-ci.log` |
| 生产构建 | `npm run build` | Vite 6.4.1；11 modules transformed；✓ built in 261ms；dist 11 files/191129 bytes | 0 | `logs/build.log` |
| 单元测试 | `npm test`（等价 `npm run unit`） | 5 files passed；34 tests passed；Duration 3.55s | 0 | `logs/unit.log` |
| 真实浏览器 E2E | `npm run test:e2e` | 自带 build（✓ built in 270ms）；Playwright 6 passed (37.1s)；JSON stats expected=6 unexpected=0 flaky=0 | 0 | `logs/e2e.log`、`playwright-results.json` |
| 关卡只读复建 | `npm run levels:check` | pinned levels match deterministic authoring；12 关数据摘要 | 0 | `logs/levels-check.log` |
| 评级见证 | `node tools/rating-witness.mjs --json 06-proof/rating-witness.json` | 12 关 S/A/B 均可达；all rating tiers reachable | 0 | `logs/rating-witness.log`、`rating-witness.json` |

`dist/` 每张文档构建均重新生成，不提交（`.gitignore` 忽略），但 `06-proof/logs/build.log` 与 `e2e.log` 保留真实输出。Playwright 配置的 `webServer` 为 `npm run preview`，只使用本地端口，无外网请求。

## 需求逐条对应

`01-brief/req-map.csv` 的 R01–R20 覆盖最终要求的规则、界面、素材、评级/续玩与无障碍，每条列主要实现与验证证据。关键对应：

| 最终需求来源 | 要求要点 | 实现入口 | 验证证据 |
|---|---|---|---|
| 原始委托 | 视觉夜海、可玩解谜、关卡推进 | `03-game/index.html`、`styles.css`、`main.js` | `screenshots/01`、`04`；E2E 冷启动/地图 |
| CR-01 | 红绿蓝、同色点亮、平镜、四向分束棱镜、岩石/光源吸收、潮位耗尽冻结 | `src/game/engine.js`、`ui/renderer.js`、`game/session.js` | `engine.test.js`（11）、E2E 失败冻结；M03 |
| CR-02 | 12 关 3 章、9/10/11 阶梯、BFS par、6 张 SVG+PNG 参考图 | `src/data/levels.json`、`tools/author-levels.mjs`、`tools/build-materials.mjs` | `levels.test.js`（6）；`rating-witness`；M01–M06 |
| CR-03 | 撤销/重开、实时计分、S/A/B、localStorage 续玩/最佳、键盘/减动画、1440 与 375 响应式、Node20 锁依赖 | `game/session.js`、`scoring.js`、`storage.js`、`main.js`、`styles.css` | `session.test.js`（8）、`scoring.test.js`（4）、`storage.test.js`（5）、E2E 6 场景、`logs/npm-ci.log` |

## 可交付水准与证据边界

- 真实 Chromium 对生产构建页面做了点击/键盘/触摸、冷启动、失败、撤销、重开、整页 reload 续玩与最佳记录持久化、地图导航、移动布局共 6 个场景；不是只测纯函数。
- 5 张截图为真实运行捕获：1440×1021 初始、1440×1000 S 级胜利弹窗、1440×1000 关卡地图、1440×1021 终章、375×1245 手机全页。尺寸/字节见 `06-proof/README.md`；像素与布局断言在 `tests/e2e/game.spec.js`。
- 实测环境是 Windows 上的 Chromium；未在 Linux/macOS 或 Firefox/WebKit 实跑，不声称跨浏览器实测。成品无平台专属运行时代码，Linux 复跑需安装 Playwright Chromium；无 Dockerfile 是纯静态前端的有意选择，非缺口。
- 自动测试不替代设计评审：美感、层级与参考图匹配程度由 `04-rubric` V 组和人工实际试玩判断。