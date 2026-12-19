# 镜潮 · 七界救世（Jingchao）

竖屏单机卡牌轮回游戏《镜潮 · 回潮录》（纯静态 HTML/CSS/JS，可离线 PWA）与 v9 改版设计文档。

## 目录

| 路径 | 内容 |
|---|---|
| `jingchao/` | 游戏本体（v8，线上已同步）：`index.html`、`data/*.js`、`js/{engine,battle,ui}.js`、`css/style.css`、`assets/`（水墨底图、图标、普惠体字体子集）、`tests/`（无头自测脚本）、`README.md` |
| `镜潮_七界救世_游戏设计文档_v9.md` | v9 修订版游戏设计文档（问题 1–5：定调句、主世界危机编年与主线结构、七界去原典化、终末潮重写、信物与终章闭环） |
| `镜潮_完整故事线.md` | 《镜潮·七界救世》完整故事线（瑟尔卡 + 七界 + 终章） |
| `镜潮_游戏大纲_v8.md` | 现行游戏 v8 的完整大纲（场景、NPC、卡牌、难度等） |
| `异世轮回录_故事分析.md` / `镜潮_轮回成长版_匹配异世轮回录.md` | 参考对象分析与成长线对照 |
| `镜潮_v8改版预览.html` | 截图版改版总览（引用的截图未随仓库提交） |

## 在线试玩

https://jingchao-reincarnation.app.workbuddy.host/?sharecode=XSSEQFTTGG

## 本地运行

```bash
cd jingchao
python -m http.server 8088 --bind 127.0.0.1
# 打开 http://127.0.0.1:8088/index.html
```

## 自测（Node.js）

```bash
cd jingchao
node tests/sim.js      # 七世流程 + 难度断言
node tests/balance.js  # 三系 x 五档难度胜率 / 回合数
node tests/e2e.js      # 无头 Chrome 全流程（需本机 Chrome；会生成 tests/shots/）
```

## 说明

- 游戏为单机存档（localStorage）；线上发布与 GitHub 仓库相互独立。
- 游戏内字体为阿里巴巴普惠体子集（自托管，离线可用）。
- 故事为同人向再创作；七界仅作气质参考，去原典化后的名词与设定见 v9 设计文档 §5 / §7。
