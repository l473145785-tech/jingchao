# 镜潮 · 七界救世（Jingchao）

竖屏单机卡牌轮回游戏《镜潮》｜**最新可玩版本 = V9.1.0**（独立工程 `镜潮-V9.1-交接包/jingchao-v9/`，纯静态 HTML/CSS/JS，可离线）。
旧版 v8《镜潮 · 回潮录》保留在 `jingchao/`（旧线上链接仍在跑 v8）。

**V9.1 在线试玩（手机直接打开）**：https://3000-haycg6fvmtbudb7gu6qig3fwkxy5g2e7pfj6jxna.ap-nanjing.agentos-run.net/
**V9.1 源码（GitHub `v9.1` 分支）**：https://github.com/l473145785-tech/jingchao/tree/v9.1

## 目录

| 路径 | 内容 |
|---|---|
| `镜潮-V9.1-交接包/` | **2026-12-20 收到的 V9.1 交接包**：`jingchao-v9/` 源码工程（9.1.0，前篇+七界 35 区+终章三结局+后日谈+二周目，185 个文件）、`试玩/镜潮-七界救世-V9.1.html` 单文件试玩、`00-镜潮V9.1工作记录与DeepSeek交接.md`、`阶段存档/` 40 档、`V9.0兼容样本/` 24 档、`设计参考/`、`界面参考/`、`验收记录/`、战斗演示 MP4 |
| `镜潮_V9.1_交接更新说明.md` | **V9.1 总索引**：交接包有什么、实装 vs V9.0 计划差异全表、旧文档更新记录、验收数字、待作者亲测的 3 件事 |
| `jingchao/` | 旧版游戏 v8（v8 线上版）：`index.html`、`data/*.js`、`js/{engine,battle,ui}.js`、`css/style.css`、`assets/`、`tests/`、`README.md` |
| `镜潮_七界救世_游戏设计文档_v9.md` | v9 设定来源（V9.0 修订稿；实装差异见设计文档顶部备注与更新说明） |
| `镜潮_完整故事线.md` | 旧原典参考故事稿（历史；**V9.1 定稿故事**见 `镜潮-V9.1-交接包/jingchao-v9/docs/七界故事全稿.md`） |
| `镜潮_v9美术设定集_全要素外观描述.md` | 主美 4 图定调 + 全要素外观 + §8.4 手机端 UI 规范 + §10 V9.1 实装对齐（图片在 `v9_art_ref/`） |
| `镜潮_v9评审结论_已拍板.md` / `镜潮_v9评审结果.md` / `镜潮_v9同步评审表.html` | 2026-12-19 评审结论、原始填答、评审表（评审已完成） |
| `镜潮_v9_七界故事参考对照.md` | 七界各自的原典气质参考 + 去原典化名词对照 + §2.5 V9.1 定稿卷名 |
| `镜潮_v9开发交接文档_已拍板版.md` / `镜潮_v9优化清单_开发者交接版.md` / `镜潮_v9同步注意事项与改动全表.md` | V9.0 规划期文档（**已被 V9.1 取代，仅作历史**；顶部均有状态横幅） |
| `镜潮_游戏大纲_v8.md` / `异世轮回录_故事分析.md` / `镜潮_轮回成长版_匹配异世轮回录.md` / `镜潮_v8改版预览.html` | v8 资料与参考分析 |

## 试玩

**V9.1（最新）**
- **在线玩（手机推荐）**：https://3000-haycg6fvmtbudb7gu6qig3fwkxy5g2e7pfj6jxna.ap-nanjing.agentos-run.net/ （微信里点右上角「在浏览器打开」）
- **手机离线包**：`镜潮-七界救世-V9.1-手机试玩包.zip`（内含单文件 HTML + `手机怎么玩.txt`）
- 单文件：解压后用 Edge / Chrome 打开 `镜潮-V9.1-交接包/试玩/镜潮-七界救世-V9.1.html`
- 或源码：`cd 镜潮-V9.1-交接包/jingchao-v9 && python -m http.server 8088 --bind 127.0.0.1` → 打开 `http://127.0.0.1:8088/`（标题页右下角显示 V9.1.0）

**v8（旧线上版，仍可用）**
https://jingchao-reincarnation.app.workbuddy.host/?sharecode=XSSEQFTTGG
```bash
cd jingchao
python -m http.server 8088 --bind 127.0.0.1
```

## 自测

**V9.1（在 `镜潮-V9.1-交接包/jingchao-v9/` 下）**
```bash
node tests/validate-data.js   # 7 卷 / 35 区 / 140 页 / 23 Boss 阶段 / 56 事件 / 18 模组 / 134 图 / 禁词
node tests/sim.js             # 规则全路线（+ --classic）
node tests/v91.js             # 35 区同行、7 次首领重试、378 入界组合、二周目
node tests/impact.js          # 8 对手 × 3 牌组，打击演出与 11 路音源
node tests/storage.js         # 存档 / 存档码 / 多标签 / 配额 / V8 隔离
node tests/migrate.js         # V9.0 样本 24 档兼容 + V8 归档
node tests/balance.js 20 --report
node tests/e2e.js             # 无头浏览器逐步点击（需本机 Edge 或 Playwright Chromium）
```
**v8（在 `jingchao/` 下）**：`node tests/sim.js`、`node tests/balance.js`、`node tests/e2e.js`。

## 说明

- **已部署（2026-12-20）**：V9.1 独立工程已推送 GitHub 分支 `v9.1`（`l473145785-tech/jingchao`，提交 `a70ebac`，旧 `main` / `jingchao/` 未覆盖）；已生成手机试玩包 `镜潮-七界救世-V9.1-手机试玩包.zip`；WorkBuddy 在线试玩链接见上。旧 v8 线上链接仍跑 v8。
  - 注：GitHub 连接器无建库权限，故 V9.1 先以**同名仓库新分支**提交；若要独立仓库 `jingchao-v9`，请手动建空库后告知再推送。
  - 在线链接为应用沙箱地址（`…agentos-run.net`），非旧 `workbuddy.host` 域名；可在「设置—数据管理—应用」管理。
- V9.1 存档：`jingchao_save_v9`（`schemaVersion=9 / schema=2 / revision=2`，备份 `jingchao_save_v9_previous`）；V9.0 旧档按 `revision=1` 旧规则可玩；V8 档归档 `jingchao_save_v3_v8_backup`，只带 5 类纪念字段。
- 美术：V9.1 已按主美设定实装 42 张原画（54 场景 × 2 密度、134 WebP、28 组 × 8 表情、42 类小怪形态）；4 张主美参考原图未随包，画风是否合意待作者实玩确认。
- 故事为同人向再创作；七界仅作气质参考，去原典化后的名词与设定见 v9 设计文档 §5 / §7；V9.1 玩家可见文本中「诺丁城 → 折泉城」「赵国 → 栖砚郡」。
- 第三方：Godot Game Feel Lab、ZzFX 1.4.1（均 MIT，见 `jingchao-v9/docs/第三方许可.md`）。
