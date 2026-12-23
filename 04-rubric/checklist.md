# 验收 Rubric — 折光潮汐（30 项二元清单）

本清单从**视觉效果（V01–V10）**、**功能行为（F01–F12）**、**定量结果（Q01–Q08）**三方面出题，供设计/美学与工程评审共同判分。每一行是一个独立的**是/否**条件：同时满足条件的所有合取项记“是”，任一不满足记“否”，没有部分分。自评列是交付方在交付时依据证据的判定，不是买方结论。

## 判定规则

- 每项满分 1 分，共 30 分；建议 V/F/Q 各占 10/12/8 分，或合并为通过率。未达到硬性功能（F01、F06–F11）时不应仅凭画面美观判为通过。
- “证据”列是仓库相对路径，静态截图对应 `06-proof/screenshots/`，可复跑日志在 `06-proof/logs/`；代码路径是检查实现与测试断言的入口。
- `python tools/audit_rubric.py` 会解析本表，校验 30 个唯一编号、三方面各 10/12/8 项、每行条件含“是/否”边界、自评列均为“是”，且所有反引号证据路径存在。
- 评审应在真实 Chromium 中打开成品亲手玩至少一关，并用表中命令复跑；截图只作视觉证据，不代替交互实测。

## 清单

| 编号 | 方面 | 判定为“是”的条件（否则为“否”） | 检查方式与证据（仓库相对路径） | 自评 |
|---|---|---|---|---|
| V01 | 视觉 | 1440×1000 桌面与 375×812 手机下页面均无横向溢出（scrollWidth ≤ innerWidth+1），手机棋盘宽 >280px 且规则、撤销、重开三按钮可见；任一不满足即为否。 | `tests/e2e/game.spec.js`、`06-proof/screenshots/01-desktop-start.png`、`06-proof/screenshots/05-mobile-375.png` | 是 |
| V02 | 视觉 | 主背景为深墨蓝、主操作按钮为暖金、辅助文字为低对比浅蓝，非白底默认样式；参考图与游戏截图共享同一夜海色盘且盘面不透明。 | `02-materials/02-palette-typography.png`、`03-game/src/styles.css`、`06-proof/screenshots/01-desktop-start.png` | 是 |
| V03 | 视觉 | 红、绿、蓝三色光同时由颜色与形状编码（红圆、绿三角、蓝菱形），在光源、灯标与图例中一致；颜色名称另有文字提示，不仅依赖色相。 | `02-materials/03-symbol-system.png`、`03-game/src/ui/renderer.js`、`06-proof/screenshots/04-chapter-3-finale.png` | 是 |
| V04 | 视觉 | 平镜金色斜线、棱镜金色菱形与分支箭头、深色岩石、发光灯标与彩色光源在静帧中可区分，画面无未绘制或错位的图形元素。 | `06-proof/screenshots/01-desktop-start.png`、`06-proof/screenshots/04-chapter-3-finale.png`、`02-materials/05-level-1-1-anatomy.png` | 是 |
| V05 | 视觉 | 标题与大数字使用 Fraunces、正文与标签使用 Outfit；在 1440 与 375 截图中 HUD、卡片、按钮与弹窗文字未被裁切、重叠或溢出容器。 | `03-game/src/styles.css`、`06-proof/screenshots/01-desktop-start.png`、`06-proof/screenshots/03-level-map.png`、`06-proof/screenshots/05-mobile-375.png` | 是 |
| V06 | 视觉 | HUD 同时显示当前关名、潮位剩余/上限、已转步数、点亮数/灯标总数与实时得分；潮位刻度已用与剩余可辨，初始 1-1 与参考线框的信息层级一致。 | `06-proof/screenshots/01-desktop-start.png`、`03-game/index.html`、`02-materials/04-hud-wireframe.png` | 是 |
| V07 | 视觉 | 交互反馈可见：无撤销历史时撤销按钮呈禁用态；键盘焦点有金色焦点环；被灯标点亮的主光更亮/更粗或带辉光，已耗尽潮位在失败时变红提示。 | `03-game/src/styles.css`、`03-game/src/ui/renderer.js`、`06-proof/screenshots/01-desktop-start.png` | 是 |
| V08 | 视觉 | 规则、关卡地图与胜利三个原生 dialog 均完成排版；规则解释三原色/平镜/棱镜/计分，胜利弹窗显示评级、步数、分数与分解式，1440 下无遮挡或纵向截断。 | `06-proof/screenshots/02-win-s-rank.png`、`06-proof/screenshots/03-level-map.png`、`03-game/index.html` | 是 |
| V09 | 视觉 | 375×812 下布局收紧为可操作的单列，棋盘为近似正方形且不超出视口，核心文案、HUD 与按钮仍可见；整页手机截图底部与主体背景连续且无横向滚动条。 | `06-proof/screenshots/05-mobile-375.png`、`tests/e2e/game.spec.js`、`03-game/src/styles.css` | 是 |
| V10 | 视觉 | 在 prefers-reduced-motion: reduce 下 CSS 动画与过渡被压到近零、Canvas 静态帧仍完整可读，全部 E2E 在此设置下通过且无内容遮挡。 | `03-game/src/styles.css`、`playwright.config.js`、`06-proof/logs/e2e.log` | 是 |
| F01 | 功能 | 冷启动即进入 1-1「初光」的 playing 状态，Canvas 有非空真实像素，HUD 与关名正确；规则按钮可打开并关闭 dialog，内容含棱镜与计分规则。 | `tests/e2e/game.spec.js`、`06-proof/logs/e2e.log`、`03-game/src/main.js` | 是 |
| F02 | 功能 | 点击平镜使其朝向在 0 与 1 间循环、合法旋转令已用潮位 +1 并即时重算光路；按 1-1 最短路径点击可过关，不以整页刷新或模拟状态伪造进度。 | `tests/e2e/game.spec.js`、`tests/unit/engine.test.js`、`06-proof/logs/e2e.log` | 是 |
| F03 | 功能 | 棱镜令主光沿原方向直行并产生一束支光：朝向 0/1/2 相对入射分别右转/折返/左转，朝向 3 不分束；平镜朝向按 / 与 \ 反射，四个方向均正确。 | `tests/unit/engine.test.js`、`03-game/src/game/engine.js` | 是 |
| F04 | 功能 | 灯标仅被同色光点亮且一旦同色到达即保持亮；异色光不点亮；岩石与光源吸收撞上的光束，不能穿过。 | `tests/unit/engine.test.js`、`06-proof/logs/unit.log` | 是 |
| F05 | 功能 | 光路对 (格子,方向,颜色) 的重复访问做闭环终止，棱镜分束与再入闭环不会无限循环或卡死（测试闭环边数 <60）。 | `tests/unit/engine.test.js`、`03-game/src/game/engine.js` | 是 |
| F06 | 功能 | 关卡地图恰好列出 3 章 12 张关卡卡，各卡显示正确尺寸与 par；可从地图进入 3-4「折光潮汐」并载入 11×11、16 潮位、6 灯标的初始盘面。 | `tests/e2e/game.spec.js`、`tests/unit/levels.test.js`、`06-proof/screenshots/03-level-map.png`、`06-proof/screenshots/04-chapter-3-finale.png` | 是 |
| F07 | 功能 | 一次合法旋转后若全部灯标同色点亮且未超潮位，状态变为 won，显示正确评级/步数/得分与胜利弹窗，并写入最佳成绩、清掉该关进行中快照。 | `tests/e2e/game.spec.js`、`03-game/src/game/session.js`、`06-proof/logs/e2e.log` | 是 |
| F08 | 功能 | 潮位耗尽而仍未全部点亮时状态变为 failed，评级为空、盘面冻结且继续点击镜片不改变朝向/步数/分数，并出现失败提示与可用的撤销入口。 | `tests/e2e/game.spec.js`、`03-game/src/game/session.js`、`06-proof/logs/e2e.log` | 是 |
| F09 | 功能 | 撤销回退最近一次合法旋转：恢复朝向、已用潮位 -1、undoCount+1、得分 -5；失败状态也可撤销回进行中。重开则把该关恢复到初始朝向、0 步、0 撤销与初始分。 | `tests/e2e/game.spec.js`、`tests/unit/session.test.js`、`tests/unit/scoring.test.js` | 是 |
| F10 | 功能 | 重开不受此前失败或撤销历史影响，得到全新的独立会话（未修改旧会话对象）；非镜片、越界或非整数坐标不耗潮位、不改变得分。 | `tests/unit/session.test.js`、`tests/e2e/game.spec.js`、`03-game/src/game/session.js` | 是 |
| F11 | 功能 | 使用版本化键 refract-tide:v1 的 localStorage：进行中一次旋转可在整页 reload 后原样续玩；过关最佳在整页 reload 后仍从存储读出并在地图显示，损坏/未知版本数据安全回退。 | `tests/e2e/game.spec.js`、`tests/unit/storage.test.js`、`03-game/src/game/storage.js` | 是 |
| F12 | 功能 | 键盘方向键移动光标、Enter/空格旋转、Z 撤销；原生 dialog 的打开/关闭可用键盘完成，并有无障碍标签与 aria-live 播报；点击棋盘外围或非光学格无副作用。 | `tests/e2e/game.spec.js`、`03-game/index.html`、`03-game/src/main.js` | 是 |
| Q01 | 定量 | 12 关全部有解；逐关 BFS 求得的 par 与 levels.json 声明一致，且求解器返回路径回放后恰在最后一步获胜。 | `tests/unit/levels.test.js`、`03-game/src/game/solver.js`、`06-proof/logs/unit.log` | 是 |
| Q02 | 定量 | 对每关穷举所有可达朝向状态求最短获胜步数，独立结果与 BFS par 完全相等，不只信任单一求解器。 | `tests/unit/levels.test.js`、`03-game/src/game/engine.js`、`06-proof/logs/unit.log` | 是 |
| Q03 | 定量 | 每关均存在合法首次获胜路径达到 S（par）、A（par+2）、B（par+4）三档阈值，且各档见证均已实际重放验证。 | `tests/unit/levels.test.js`、`03-game/src/game/witness.js`、`06-proof/logs/rating-witness.log` | 是 |
| Q04 | 定量 | 得分函数为 100×亮灯数 + 20×max(0, 潮位上限−已用) − 5×撤销次数，非负且不奖励超支；评级 S 当步数≤sMax、A 当≤aMax，其余合法过关为 B。 | `tests/unit/scoring.test.js`、`tests/e2e/game.spec.js`、`03-game/src/game/scoring.js` | 是 |
| Q05 | 定量 | 1-1 用 par=3 步过关评级为 S，亮 3 灯、剩 4 潮位、未撤销，得分为 100×3+20×4=380，弹窗与 localStorage 最佳记录均为 380。 | `tests/e2e/game.spec.js`、`06-proof/screenshots/02-win-s-rank.png`、`06-proof/logs/e2e.log` | 是 |
| Q06 | 定量 | 1-1 转 1 次后撤销：已用潮位 1→0、undoCount 0→1，分数恰比初始少 5；撤销后的朝向与初始一致（键盘 E2E 实证）。 | `tests/e2e/game.spec.js`、`tests/unit/scoring.test.js`、`06-proof/logs/e2e.log` | 是 |
| Q07 | 定量 | 合法旋转每次令已用潮位恰 +1，达到上限 7 的同一刻失败；非光学格点击与越界键盘操作潮位增量为 0；失败撤销后已用为 6。 | `tests/e2e/game.spec.js`、`tests/unit/session.test.js`、`06-proof/logs/e2e.log` | 是 |
| Q08 | 定量 | 数据集中恰有 3 章×每章 4 关=12 关；三章盘面分别为 9×9、10×10、11×11 且各 4 关；各关布局规范化签名两两不同；素材目录与运行时 levels.json 字节一致。 | `tests/unit/levels.test.js`、`02-materials/levels.json`、`03-game/src/data/levels.json`、`06-proof/logs/unit.log` | 是 |

## 覆盖统计

- 总计：30 项；视觉 10、功能 12、定量 8；自评“是” 30 项。
- 与需求映射：V 组对应变更单 01–03 的视觉/无障碍条款；F 组对应玩法、会话与持久化；Q 组对应 par/评级可达性、计分与数据规模。详见 `../01-brief/req-map.csv` 与 `../06-proof/ac3-rubric.md`。
