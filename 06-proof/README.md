# 06-proof — 真实运行证据导航

本目录保存 2026-12-23 在本机真实执行的日志、Playwright JSON 统计、评级见证数据与 5 张由端到端测试捕获的 PNG。日志来自实际命令输出，以 UTF-8（无 BOM、LF）落盘，末尾追加 `EXIT=<code>`；没有手写改写的测试结论。`playwright-artifacts/`、`rating-witness.json` 与运行日志不属于源码资产 manifest，但随仓库作为证据保留。

## 最终运行一览（详见 `logs/`）

| 命令 | 日志 | 真实结果摘要 | EXIT |
|---|---|---|---|
| `npm ci --no-audit --no-fund` | `logs/npm-ci.log` | added 56 packages in 2s | 0 |
| `npm test`（等价 `npm run unit`；实际执行 `npm run unit` 并传默认 reporter） | `logs/unit.log` | 5 测试文件，34 passed (34)，Duration 3.55s | 0 |
| `npm run test:e2e` | `logs/e2e.log`；`playwright-results.json` | 先 build（11 modules，270ms），Playwright 6 passed (37.1s)；stats expected=6, skipped=0, unexpected=0, flaky=0, duration≈37117ms | 0 |
| `npm run build` | `logs/build.log` | 11 modules transformed，✓ built in 261ms；dist 11 files，191129 bytes | 0 |
| `npm run levels:check` | `logs/levels-check.log` | pinned levels match deterministic authoring；列出 12 关 par/limit 摘要 | 0 |
| `node tools/rating-witness.mjs --json 06-proof/rating-witness.json` | `logs/rating-witness.log` | 12/12 关的 S/A/B 见证均存在；all rating tiers reachable | 0 |
| `python tools/build-provenance.py` | 见下方最终清单（会更新 `05-license/sha256.txt`） | 生成 15 行登记表与 82 文件全资产清单 | 0 |
| `python tools/audit_rubric.py` | `logs/audit-rubric.log` | BINARY-OK 30 | 0 |
| `python tools/audit_license.py` | `logs/audit-license.log` | manifest_files=82，哈希与覆盖全部通过；LICENSE-OK train=true remix=true rows=15 | 0 |
| `python tools/audit_origin.py` | `logs/audit-origin.log` | genre=web_game levels=12 reused=0 | 0 |
| `python tools/verify_pack.py` | `logs/verify-pack.log` | PACK-COMPLETE，manifest_files=82 | 0 |

环境：Windows；Node v22.22.2；npm 11.12.1；Python 3.11.9；Vite 6.4.1；Vitest 3.2.4；@playwright/test 1.66.1 的 Playwright 缓存 Chromium headless。初始一次 E2E 因新加的持久化断言误写选择器 `#best-badge` 失败（5 passed / 1 failed）；改为页面真实 id `#best-rating` 后清理失败产物并重跑，最终 `logs/e2e.log` 为完整的 6 passed / EXIT=0 记录。

## 截图（真实页面，不是素材示意图）

| 文件 | 尺寸（像素） | 字节 | 捕获场景 |
|---|---|---|---|
| `screenshots/01-desktop-start.png` | 1440×1021 | 963634 | 1440×1000 viewport 冷启动 1-1，fullPage；另有规则弹窗断言但未截图 |
| `screenshots/02-win-s-rank.png` | 1440×1000 | 353780 | 点击 par 路径过关，S 级 380 分胜利弹窗 |
| `screenshots/03-level-map.png` | 1440×1000 | 465244 | 三章 12 关卡地图 dialog |
| `screenshots/04-chapter-3-finale.png` | 1440×1021 | 983986 | 从地图进入 3-4，11×11、16 潮位、6 灯标，fullPage |
| `screenshots/05-mobile-375.png` | 375×1245 | 335925 | 375×812 手机视口通关前初始全页，无横向滚动 |

截图由 `tests/e2e/game.spec.js` 在真实 Chromium 中运行时覆盖写入；E2E 同时在 1440 与 375 宽度断言无横向溢出，并对 Canvas 像素抽样确认非空、颜色数 >12。PNG 尺寸由 System.Drawing 实测。

## 证据文档

- `ac1-task-package.md`：四部分题包与文件对应。
- `ac2-runnable.md`：干净安装/构建/运行与逐条需求对应、命令与真实结果。
- `ac3-rubric.md`：三方面 30 项二元 rubric、可复现判据与定量互证。
- `ac4-license.md`：来源、授权覆盖训练/评测/改写、第三方与哈希。
- `ac5-original.md`：网页游戏题型的实现证据、原创与未复用说明。

## 复跑约定

在仓库根先 `npm ci`，再按上表运行。`npm run test:e2e` 自带 `vite build` 并启动 `vite preview` 本地预览端口 4173；`rating-witness` 与审计脚本可直接复跑。若重跑测试，`playwright-results.json`、截图和日志会被更新，属于预期行为；当前提交版本以 git 提交和 `05-license/sha256.txt` 定格。