# 折光潮汐 · Refract Tide

一道原创的 **Visual Coding 网页游戏题** 完整题包：三色光、斜镜、分束棱镜与有限潮位的 Canvas 2D 解谜游戏，12 关分 3 章（9×9 → 10×10 → 11×11），并附原始需求、视觉参考素材、30 项二元验收 rubric、权利合规登记与可复跑证据。

> 这是本单新作的**完整题包**，不是只交一个游戏。被测模型可只拿 `01-brief` 与 `02-materials` 产出作品；`03-game` 是参考成品；评审用 `04-rubric/checklist.md` 与 `06-proof` 核验。

## 交付地图

| 路径 | 内容 |
|---|---|
| `01-brief/` | `原始委托.md`（虚构“潮汐小组”真实口吻委托）+ 三份需求变更单 + `req-map.csv`（R01–R20 需求到文件/证据映射） |
| `02-materials/` | 6 张自绘参考图的 SVG 源与 1200×800 PNG + `levels.json` + 素材说明 |
| `03-game/` | 可运行成品：HTML/CSS/JS ES Modules、Canvas 2D、Web Audio、本地字体、Vite 构建、单测与 E2E |
| `04-rubric/checklist.md` | 30 项是/否条件：视觉 10、功能 12、定量 8，每项列证据路径 |
| `05-license/` | `ORIGINAL-WORK-STATEMENT.md`、`THIRD-PARTY-NOTICES.md`、`asset-register.csv`、`sha256.txt`、许可证原文副本 |
| `06-proof/` | 真实运行日志、Playwright JSON、5 张真实截图与 AC1–AC5 证据导航 |
| `tools/` | 关卡作者/校验、评级见证、参考图重建、三项审计、题包总检 |

## 环境与快速验收

- 需要 Node.js ≥ 20（实测 22.22.2）、npm（实测 11.12.1）；E2E 另需 Playwright Chromium（如缺失运行 `npx playwright install chromium`）。审计脚本只需 Python 3.11+ 标准库（实测 3.11.9）。
- 纯前端静态应用，**无后端、无数据库、无外部账号、无运行期网络请求、无 Docker 必要性**；不需要环境变量或密钥。

```powershell
# 仓库根；Windows PowerShell 示例
Set-Location refract-tide
npm ci --no-audit --no-fund      # 按 package-lock.json 安装，约 5–20 秒
npm test                        # Vitest：5 文件 34 tests
npm run test:e2e                # 先 vite build，再 headless Chromium：6 tests，约 25 秒
npm run build                   # 生成 dist/（被测目录外的仓库根 dist）
npm run serve                   # 本地预览端口 4173；游戏开发模式 npm run dev 端口 5173
npm run levels:check            # 只读：按作者约束与基准种子重建 12 关并逐字节比对固化的 levels.json
node tools/rating-witness.mjs   # 输出每关 S/A/B 见证步数，末行 all rating tiers reachable
python tools/verify_pack.py     # PACK-COMPLETE ...
python tools/audit_rubric.py    # BINARY-OK 30
python tools/audit_license.py   # LICENSE-OK train=true remix=true rows=15
python tools/audit_origin.py    # genre=web_game levels=12 reused=0
```

`npm run unit`、`npm run play` 与 `npm run test`、`npm run test:e2e` 等价；`npm run serve` 是预览别名。详细运行说明与规则见 `03-game/README.md`。

## 玩法与规则速览

- 每关由红/绿/蓝光源、灯标（圆/三角/菱形形状编码）、岩石、平镜与分束棱镜组成。点击或用方向键选格后以 Enter/空格旋转镜片，每次合法旋转消耗 1 点潮位。
- 平镜为 `/` 或 `\`，反射对应四方向。棱镜主光继续直行，支光相对入射方向随朝向依次右转、折返、左转、同向不分束。
- 光束前进直到出界或被岩石/光源吸收；同色到达灯标即点亮且保持，异色不点亮；重复的（格子,方向,颜色）终止传播。
- 全部灯标同色点亮且潮位未耗尽即过关；潮位恰好耗尽仍未全亮则失败并冻结。撤销回退一步（`−5` 分），重开重置该关。潮位上限内任意合法过关均成功，评级按步数：S ≤ par，A ≤ par+2，其余为 B。
- 得分 = 100×亮灯数 + 20×max(0, 潮位上限−已用) − 5×撤销次数。最佳按“评级优先、同级高分”的规则保留，`localStorage` 键为 `refract-tide:v1`，支持续玩、最佳记录、静音与减动画。

## 关卡是怎样制作的（如实说明）

提案最初设想“手工摆盘”。实际实现为：`tools/author-levels.mjs` 为每关写定盘面尺寸、光源/灯标/岩石位置或规模、镜片与棱镜数量等**作者约束蓝图**（`BLUEPRINT`），用固定基准种子做确定性随机搜盘，调用游戏同一 BFS 求解器筛出有解且 par 等于理想步数的布局，再固化为 `levels.json`。因此布局是“作者约束 + 种子化搜索 + BFS 校验”，**不是逐格纯手工摆放**；三章主题、色彩与命名、规则与阈值均由作者定义。`npm run levels:check` 以只读方式重跑并逐字节比对两份 `levels.json`。

## 权利与来源

- 本包原创文字、六张参考图（SVG 与 PNG）、关卡、代码、音效合成参数与证据文档按 **CC-BY-4.0** 发布；`05-license/ORIGINAL-WORK-STATEMENT.md` 明确许可复制、加工、再分发及 **AI 模型训练/评测**。
- 第三方仅包括：嵌入的 Fraunces/Outfit 拉丁字形 woff2（SIL OFL-1.1，附许可证与版权行）、构建与测试依赖 Vite/Vitest（MIT）及 Playwright（Apache-2.0，不嵌入成品）。逐项来源、版本、作者、授权与哈希见 `05-license/asset-register.csv`、`THIRD-PARTY-NOTICES.md` 及 `sha256.txt`。
- 无真实生产数据、有效凭据、隐私、客户名、外部图片、音频采样或未授权内容；光源与音效均由本地代码绘制/合成。`audit_origin.py` 是包内来源与复用信号审计，不等同于全球法律检索。

## 实测证据与差异记录

- 最终实际运行结果、命令退出码、截图与 Playwright 报告摘要集中列在 `06-proof/README.md` 与 `06-proof/ac1-task-package.md` 至 `ac5-original.md`；交付正文与本单 `REVIEW.md` 只引用这些真实记录。
- 与提案的差异：12 关布局由“约束 + 种子化搜索 + BFS”生成而非纯手工逐格摆盘（数量、章节、尺寸、关卡主题与规则均兑现）；其余视觉素材、三色光、分光、撤销/重开、评级、续玩、单测/E2E、授权与审计均落地。正文候选如实说明，不宣称无法证实的商业级内容。
- `sha256.txt` 覆盖源码、素材、文档、测试、工具、静态截图与根 `.gitattributes` 共 82 个文件；不包含自身、登记表、依赖目录、构建产物与可重跑日志（原因见许可证声明）。根 `.gitattributes` 规定文本按 LF 写入 Git，PNG 与 woff2 按二进制处理，避免 Windows `core.autocrlf` 改变被哈希约束的字节。`tools/verify_pack.py` 的通过表示目录、关键文件、交叉一致性与二元 rubric 完整，不替代买方验收。