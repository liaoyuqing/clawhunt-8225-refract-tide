# AC4 — 素材来源与授权：覆盖训练、评测与改写加工

订单 AC4 原文：“附素材来源与授权说明：授权覆盖模型训练并允许改写加工，来源可追溯。”

## 授权文件与范围

- `05-license/ORIGINAL-WORK-STATEMENT.md`：本包原创文字、6 张参考图（SVG+PNG）、关卡数据、代码、Canvas/Web Audio 方案、测试/工具与证据文档按 **CC-BY-4.0** 发布，**明确许可为 AI 模型训练、微调、评测、基准测试而复制/输入/处理/改编/再分发**，允许改写加工与衍生，仅要求公开分享时署名、附许可证并说明改动。
- `05-license/THIRD-PARTY-NOTICES.md`：Fraunces 与 Outfit 的 7 个 latin woff2 子集（SIL OFL 1.1，附版权与许可证全文）；Vite 6.4.1 / Vitest 3.2.4（MIT）、@playwright/test / playwright-core 1.66.1（Apache-2.0）为开发/测试依赖，不嵌入 dist。许可证原文副本在 `05-license/licenses/`，字体 OFL 原文在 `03-game/src/assets/fonts/`。
- 没有购买素材、外部图片、照片、音乐采样、第三方游戏代码或真实生产数据；Web Audio 音效由 `audio.js` 在运行时用振荡器合成。

## 登记表与可追溯性

- `05-license/asset-register.csv` 共 15 行（A001–A015）：A001–A006 六张参考图各含 SVG+PNG 两路径和两 SHA-256；A007 两份 levels.json；A008 游戏源码（集合作 manifest 引用）；A009 题包文档/测试/工具；A010 Web Audio 代码；A011–A012 字体与许可文本；A013–A015 工具许可记录。字段含 asset_id、title、type、path、author、created、source、license、ai_train、remix、sha256、notes。
- 每行 `ai_train=yes`、`remix=yes`：原创行是明确授予；字体/工具行记录其各自许可（OFL 允许使用、嵌入、修改；MIT/Apache-2.0 允许使用、复制、修改、分发）并在 notes 说明没有额外 AI 条款，不把第三方改写成自有资产。适用原许可证条款。
- `05-license/sha256.txt` 共 **82 行**，由 `tools/build-provenance.py` 对 LF 规范化后的实际字节计算，覆盖源码、素材、文档、测试、工具、静态截图与根 `.gitattributes`；不包含自身、登记表、node_modules/dist、可重跑日志和 Playwright JSON。登记表中的真实文件逐个比对哈希；集合资产在 manifest 中逐路径核查。
- `python tools/build-provenance.py` 生成登记与清单；`python tools/audit_license.py` 实测输出 `manifest_files=82 verified_hashes_and_manifest_coverage=true` 与 `LICENSE-OK train=true remix=true rows=15`（`06-proof/logs/audit-license.log`），校验字段、唯一编号、允许的许可证集合、yes 权限、文件存在、哈希、OFL/MIT/Apache 文本、原创声明中的训练/评测/改编关键词、六张图与关卡/音效覆盖、manifest 引用。
- Windows `core.autocrlf` 不再改变受哈希约束的字节：根 `.gitattributes` 设 `* text=auto eol=lf` 并把 PNG/woff2 标为 binary；全仓库文本工作区与 Git 索引统一为 LF。A015 Playwright 许可原文仅统一换行，当前为 11,399 字节、SHA-256 `7fab1461b41970ff376f1c9303a637076bfaaeb71cd12dd3a1c44aaf59a1a2b9`，与登记表及清单一致，许可正文未改写。

## 合规边界

- 本包不包含真实个人、客户名、联系方式、有效凭据、密钥、真实生产数据或隐私；委托代号“潮汐小组”是虚构设定。
- 字体为未改字形的 OFL 分发文件，若再分发或嵌入请遵守 OFL（包括版权声明、许可文本、非单独出售字体、保留名规则）；工具许可原文已随仓库保存。
- 哈希与审计证明包内登记/引用与当前文件一致，不能替代对全球范围权利的法律检索；本项目原创性依据见 `ac5-original.md`。