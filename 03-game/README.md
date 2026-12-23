# 折光潮汐 — 可运行参考成品

原创 Canvas 2D 三色光解谜。此目录是 `03-game` 参考实现；完整题包说明见仓库根 `../README.md`，输入需求与参考图分别见 `../01-brief/`、`../02-materials/`。

## 依赖与环境

- Node.js ≥ 20（实测 Windows 上的 v22.22.2），npm 11.12.1；`.nvmrc` 写 `20`，`package.json` 声明 `engines.node >= 20`。
- 运行时仅用现代浏览器原生 Canvas 2D、ES Modules、Web Audio、`localStorage`；无运行时 npm 依赖、无 CDN、无后端/远程字体/跟踪。开发依赖：Vite 6.4.1、Vitest 3.2.4、@playwright/test 1.66.1，版本在 `package-lock.json` 锁定。
- 自动化端到端测试用真实 Playwright Chromium headless；若机器未缓存浏览器，在仓库根执行 `npx playwright install chromium`（需联网下载一次）。也可用 `npx playwright install --with-deps chromium` 补齐系统库（Linux）。

## 安装、运行与预期

在**仓库根**执行：

```powershell
npm ci --no-audit --no-fund   # 约数秒到十余秒，最终打印安装包数；本机实测约 5–8 秒
npm run dev                   # Vite 开发服务，本地端口 5173，打开终端给出的本地地址
npm run build                 # 产出到仓库根 dist/；Expected: vite v6.4.1 building… ✓ built in … ms
npm run serve                 # vite preview，本地端口 4173，打开终端给出的本地地址
```

- 生产入口：`dist/index.html`（相对基路径 `./`，可放到任意静态服务器子目录）。构建不需要环境变量、密钥或网络。
- 首次访问自动进入 1-1「初光」；`?level=3-4` 可直接载入终章（在 URL 查询串后使用）。
- 不提供 Dockerfile：没有服务端进程或外部状态；如本地无 Node，可用任意静态 HTTP 服务器托管 `dist/`，但字体 `@font-face` 走相对资源，需通过 HTTP 访问而非直接双击 `index.html`。

## 玩法操作

- 鼠标/触摸：点镜片（平镜或棱镜）旋转；点岩石/空白/灯标等非光学格不耗潮位，也不扣分。
- 键盘：先 Tab 到棋盘；方向键移动金色光标，Enter 或空格旋转光标处镜片，`Z` 或 `z` 撤销，`R` 重开；顶栏按钮可打开规则、声音与关卡地图。原生 dialog 支持 Esc 关闭。
- 撤销：恢复该次旋转前的朝向，已用潮位 −1，撤销计数 +1，实时得分 −5。重开：该关回到初始朝向/0 步/0 撤销。
- 失败后盘面冻结，不能继续旋转；仍可撤销最近一步或重开。过关后从弹窗进入下一关或重玩，地图会列出 12 关与历史最佳。

## 规则与计分（实现的权威语义）

1. 光源初始发出一条本色的光，方向 E/S/W/N；光在正交网格逐格前进。出界结束；撞岩石或被光源吸收；撞到同色尚未亮的灯标会点亮并使其保持亮，之后可继续接受任意同色光；异色光经过灯标不点亮也不止步。
2. 平镜朝向 0 为 `/`（E→N、S→W、W→S、N→E），朝向 1 为 `\`（E→S、S→E、W→N、N→W）；每次翻转在两朝向间切换。
3. 棱镜朝向 0..3 时，主光沿入射方向继续直行，同时发出一束支光，相对入射方向依次右转（0）、折返（1）、左转（2）、同向且不分束（3）。朝向每转一次 +1 mod 4。折返支光可回到自己的光源并被吸收，主光仍继续。
4. 同一 (格子, 入射方向, 颜色) 被同束光或不同光路重复访问即终止该支，避免闭合无限传播。`engine.js` 用紧凑的 visited 键保证终止，且区分三种颜色。
5. 每次合法旋转：used +1。旋转后先判是否全部灯标已亮（且 used ≤ 潮位上限）→ `won`；否则若 used = tideLimit → `failed`；否则 `playing`。若初始朝向已全亮（数据中不存在），初始状态仍按全亮判为过关。
6. 得分 `score = 100*litCount + 20*max(0, tideLimit-used) - 5*undoCount`。亮灯数来自当前光路实时重算。评级 `S` 若过关步数 ≤ `rating.sMax`（=par），`A` 若 ≤ `rating.aMax`（=par+2），其余为 `B`。每关可达步数受翻转奇偶性影响，故三档实际见证步数为 par、par+2、par+4（末者等于 tideLimit）；`par` 以下没有合法首次获胜，`par+1` 不存在合法首胜，`par+4` 的 B 见证仍在上限内。
7. `localStorage["refract-tide:v1"]` 保存 `best`、进行中 `sessions`、`lastLevelId`、`muted`。恢复时校验结构并重算胜局，不信任过期分数；损坏或未知版本回退空状态。存储不可用时使用内存回退，游戏不崩。最佳：S>A>B 优先，同级取高分，同分保留先到者。

## 测试与证据

```powershell
npm test                 # Vitest 5 文件 34 tests：引擎/计分/会话/存储/关卡数据与独立 par 验证
npm run test:e2e         # 重建 dist 后用 Chromium 跑 6 个场景；结果与截图写入仓库根 06-proof
npm run levels:check     # 只读重建并逐字节比对固化关卡
node tools/rating-witness.mjs   # 全关 S/A/B 见证；可加 --json 06-proof/rating-witness.json
```

- 单元测试在 `../tests/unit/`：真实断言引擎反射/分束/吸收/闭环、计分边界、会话不可变性与失败撤销、存储净化、12 关 BFS par 与**独立暴力枚举**互证、S/A/B 三档合法见证。
- E2E 在 `../tests/e2e/game.spec.js`，直接操作构建后的生产页面（`vite preview` 本地端口 4173）：Canvas 非空像素、点击最短路径过关、失败冻结与撤销/重开、reload 续玩与最佳持久化、键盘操作、375×812 手机布局。截图是 Playwright 实测产物，不是手绘示意。
- 详细日志、截图与限制见 `../06-proof/README.md`。本次在 Windows 的 Playwright `chromium-1260` 缓存下实测；Linux 上使用相同 Playwright 命令并安装其 Chromium 即可，包内没有平台专属代码。

## 结构

```text
03-game/
  index.html                 语义化界面、三个原生 dialog、aria-live、规则/图例
  public/favicon.svg         原创站点图标
  src/main.js                控制器：载入关卡、输入、提示、持久化、弹窗与只读测试快照
  src/styles.css             夜海主题、响应式、焦点、禁用、减动画
  src/game/engine.js         光路仿真与旋转（纯函数，可 Node 直接读取）
  src/game/solver.js         BFS 最短路、可达 par、状态空间
  src/game/scoring.js        计分与评级
  src/game/session.js        不可变会话：旋转/撤销/重开/恢复
  src/game/storage.js        版本化 localStorage 与净化
  src/game/witness.js        精确步数首次获胜见证（评级可达性）
  src/ui/renderer.js         程序化 Canvas 2D 棋盘、光束、形状编码、光标
  src/ui/audio.js            运行时 Web Audio 振荡器合成，无音频采样
  src/data/levels.json       3 章 12 关权威数据（与 02-materials 副本逐字节一致）
  src/assets/fonts/          本地 Fraunces/Outfit woff2 子集 + OFL 全文
```

`main.js` 暴露 `window.refractTide` 的只读 `snapshot()`/`status()` 给 E2E 作状态断言；游戏逻辑不依赖该调试入口。页面布局在 ≥1120px 为棋盘+侧栏双列，≤760px 收紧，375px 下仍无横向滚动。

## 授权

本目录原创代码与字体以外的自有资产按 CC-BY-4.0；字体按 SIL OFL-1.1，依赖按 MIT/Apache-2.0。详见仓库根 `../05-license/`。