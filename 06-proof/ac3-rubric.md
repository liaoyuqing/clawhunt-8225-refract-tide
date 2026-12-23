# AC3 — 三方面可检查、每条可判是/否的 rubric

订单 AC3 原文：“rubric 对视觉效果、功能行为、定量结果三方面各有可检查的达标条件，每条能判是或否。”

- 文件：`04-rubric/checklist.md`，共 **30** 项：**视觉 V01–V10（10）**、**功能 F01–F12（12）**、**定量 Q01–Q08（8）**。
- 每行有唯一编号、方面、判“是”的合取条件、检查方式/证据路径和交付自评。表头规定：任一合取项不满足即“否”，无部分分；审计要求每行自评恰为“是”，不把交付方自评冒充买方结论。
- `python tools/audit_rubric.py` 实际输出 `BINARY-OK 30`（`logs/audit-rubric.log`）：解析表格，验证无重复/缺失编号、三方面计数 10/12/8、条件长度与边界、反引号内每条证据路径在仓库存在。当前 30 项自评均为“是”。

## 三方面如何检查

| 方面 | 内容举例 | 客观锚点/证据 |
|---|---|---|
| 视觉效果 V01–V10 | 1440/375 无横向溢出；深墨蓝/暖金/三色光；颜色+圆/三角/菱形双编码；字体层级；HUD 读数完整；禁用/焦点/点亮反馈；三 dialog 排版；减动画 | 实测截图 `screenshots/01`–`05`；`tests/e2e/game.spec.js` 的 overflow/棋盘尺寸/按钮可见/Canvas 像素断言；`styles.css`、`renderer.js`、`index.html`；M01–M04 参考图 |
| 功能行为 F01–F12 | 冷启动；平镜旋转；棱镜四朝向主/支光；吸收与同色；闭环终止；12 关卡地图；won/failed 状态；撤销/重开；localStorage 续玩与最佳；键盘/ARIA | Vitest：engine 11、scoring 4、session 8、storage 5、levels 6 共 34；Playwright 6 场景（真实点击/键盘/触摸、reload）；源码路径逐行可查 |
| 定量结果 Q01–Q08 | 12 关皆可解且 par 与 BFS 一致；独立暴力枚举最短步互证；S/A/B 三档合法见证；得分公式、clamp、评级阈值；1-1 S 为 380；撤销 −5；潮位 +1/−1；3×4 结构/尺寸分布/布局唯一/副本一致 | `tests/unit/levels.test.js` 的 BFS 回放与独立枚举；`tools/rating-witness.mjs` 实测 12 行（S=83 步合计、A=107、B=131）；E2E 精确分数/步数/评级断言；`logs/unit.log`、`logs/rating-witness.log`、`rating-witness.json` |

## 定量互证细节

- **最短 par**：`03-game/src/game/solver.js` 对每关朝向状态做 BFS；`levels.test.js` 同时穷举可达朝向并独立计算首次获胜的最短步数，二者逐关相等，再回放 BFS 路径验证。
- **评级可达性**：`witness.js` 用分层 BFS 找恰好指定步数的首次获胜路径（禁止中途已赢）；`tools/rating-witness.mjs` 为每关输出 S=par、A=par+2、B=par+4(=tideLimit) 见证，12 关均成功。B 档不是仅靠阈值推断，而是有真实合法路径。
- **真实点击过关**：E2E 在 1-1 按求解器 par 路径逐次点击（3 步），断言 used 递增、playing→won、S、score 380、弹窗文本、localStorage 最佳 `{rating:"S",steps:3,score:380}`，并在整页 reload 后从地图读回“最佳 S”。
- **失败/撤销/潮位**：E2E 点同一平镜至上限 7 次触发 failed，冻结后点击无效；撤销后 orientations 恢复 `[1,1,0]`、used=6、undoCount=1；重开回到初始。键盘 E2E 验证一次旋转后 Z 撤销 used 0、undoCount 1、分数 −5；非光学格点击或 Enter 无增量。
- **边界**：得分 `max(0, tideLimit-used)` 在单元测试覆盖超支 clamp；评级边界 S/A/B 与排序单测覆盖；S/A/B 在真实关卡可达性由见证覆盖。

## 使用边界

本表是交付方按证据自评 30/30 的二元清单，供买方复评逐项打勾；没有把“大致像”“基本可用”等主观程度当作是/否条件。视觉项仍需评审人对截图/实机作审美判断；任何一项证据失效或条件不满足，应记“否”而不是部分分。