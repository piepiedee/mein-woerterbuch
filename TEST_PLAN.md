# Mein Wörterbuch · 全量测试计划（TEST_PLAN.md）

> 触发式/定时执行的穷举测试计划。**任何新会话读本文件即可直接开工**，不依赖历史对话。
> 触发口令：「跑测试计划」（全量一轮）／「测试计划：搜索页」（单模块）／定时任务自动触发。
> 背景：本项目是 100% 静态、移动端优先的德语学习 App（A1–B1），托管在 GitHub Pages，所有进度存浏览器 localStorage。目标是让「真实用户一定会遇到、只是还没遇到」的 bug 提前暴露。

## 0. 目标与原则

- **像真实用户一样用**：能点的都点、能输的都输、能开的都开、能关的都要能关。
- **覆盖率靠 DOM 枚举保证，不靠人脑记忆**——脚本列出所有可点元素，逐个测，漏不掉。
- **渐进式**：一次只做一个模块也完全 OK，进度记在 §5，每次会话接着做，最终收敛到全覆盖。
- **发现即闭环**：真 bug → 修复 → 验证 → 固化成行为钩子 → 标记已验证。
- 本地部署、token 不设限、闲时执行——允许 AI-driven 探索，不追求快，追求扎实。

## 1. 测试范围清单

### 1.1 页面/标签（每个：进入 → 枚举可点元素 → 逐个交互 → 检查报错/白屏/布局）

底部导航（`#bottomNav`，4 项）+ 顶部栏：

- [ ] **顶部栏**：📻 Podcast 入口、⚙️ Stand 菜单（`#standMenuBtn`）、📊 统计/设置（`#qsOpenStatsBtn`）
- [ ] **Suche / Wörterbuch（字典搜索）**：搜索框输入（德语/中文/不完整词）、6 级排序去抖搜索、搜索结果列表、单词卡展开、`ℹ️` 信息按钮、`文/A` 翻译图标（`exz`）、`[🔊]` 发音、`[💬]` 例句音频、星标/再来/已掌握、动词交叉链接
- [ ] **筛选栏（4 条）**：`[☐/☑]` 多选筛选引擎、级别/单元筛选、Option-B 多选、筛选抽屉、`🎚️ Filter` 侧边抽屉
- [ ] **Laut lesen / Lesen（阅读）**：SRS 卡片堆、卡片翻转、Echo-Studio 录音、`deckLastCardId` 记忆、3D 卡包 carousel、博物馆卡时间线、可展开 Lesen 工具栏
- [ ] **Spiele（游戏，center-tab）**：6 个词汇小游戏 + 1 题照护问答、`#gameModal` 答题流程（进度条/连击/结算）、游戏入口
- [ ] **Grammatik（语法，dock 内 `data-gmode="grammatik"` 切换）**：Satz-Umbau、👆 Tap-the-Mistake、Detektiv、Grammatik-Blitz、💬 Dialog-Antwort、Stammformen-Sprint（2 部分卡 + hat/ist + `ap3` 音频）、Verben+Präp.、Phonetik Echo-Studio、Kurz-Spickzettel（`sein`/`sich` 过滤）、📓 Vokabelheft 句子挖掘
- [ ] **Garten（花园）**：全景视差、像素猫（`window.GART`）、🎵 音乐盒、Tamagotchi 照护（Morgen/Nachmittag/Abend 3 餐槽）、忽视→枯萎花/猫回家、6 个词汇小游戏、猫 roster（`#catRosterModal`）
- [ ] **Stand / 统计**：📊 统计面板、热力图（`#heatmapGrid`，点格子看当日）、成就、每日任务、审计日志（`#auditModal`）
- [ ] **Backup & Optionen**：`#exportProgressBtn`（复制备份）、`#importProgressBtn`（粘贴备份）、导入导出往返一致性

### 1.2 弹层（每个弹层三条关闭路径都要测：✕ 按钮 / 点遮罩 / 完成按钮）

主 `index.html` 里的 `game-modal` 弹层：

- [ ] `#podcastModal`（📻 全局播客，`#closePodcastModalBtn`）
- [ ] `#catRosterModal`（猫名册）
- [ ] `#auditModal`（审计日志）
- [ ] `#gameModal`（小游戏 & 语法 drill，`#closeGameModalBtn`，含进度/连击/结算）
- [ ] `#infoModal`（ℹ️ 信息，`#closeInfoModalBtn`）
- [ ] `#secretCheatDrawer`（🐾 Geheimtür 彩蛋抽屉，开/关切换）
- [ ] `#searchPopups`（搜索弹出层）
- [ ] 单词卡/例句展开层、筛选抽屉、Stand 下拉菜单（⚙️）
- [ ] 备份导入/导出确认层

### 1.3 交互与输入

- [ ] 点按 / 长按 / 下拉刷新 / 双击缩放（**应禁用**）/ 捏合（**应禁用**）/ 左滑（如有）
- [ ] 搜索框：德语变音字母（ä/ö/ü/ß）、中文输入、超长、非法字符、空输入、去抖
- [ ] 音频：`[🔊]` 播放/重播、`playbackRate` 在 `loadedmetadata` 后重设、预加载当前+下一个 MP3、Echo 录音（`audio/mp4`、`start(200)`、退出停轨道）
- [ ] 输入边界：搜索词（超长、emoji、特殊字符）、备份粘贴（非法 JSON、超长、空）
- [ ] 主题切换：`forest`/`cafe`/`sakura`/`night`/`auto` 四主题 + 自动，密度/字号/ handedness 缩放

### 1.4 状态组合（同一模块在不同状态下各测一轮）

- [ ] 空数据（首次打开，无 localStorage）／ 有进度数据 ／ 老用户回访（`mein_woerterbuch_progress_v1` 已存在）
- [ ] 日间 ／ 夜间 ／ 自动主题（跟随系统）
- [ ] 有音频文件 ／ 无音频（`--no-audio` 构建）
- [ ] 移动端竖屏（390px 基准）／ 桌面宽屏 ／ iOS Safari ／ Android Chrome

## 2. 测试方法（两层）

### Tier 1：确定性扫测脚本 `tests/sweep.js`（待建）

- 纯 Node + CDP（Chrome DevTools Protocol，Node 22 内置 WebSocket，**零依赖**）
- 每次启动**全新**无头浏览器（`--user-data-dir` 用临时目录，跑完即删，不污染状态）
- 流程：加载页面 → DOM 枚举所有可点元素（button/input/select/[onclick]/cursor:pointer 等）→ 逐个发**真实鼠标事件**（Input.dispatchMouseEvent 按下→抬起，不是合成 .click()）→ 每步记录：console 报错、DOM 变化、弹层开/关、截图
- 输入框：Input.insertText 输入测试文本，检查是否被接受
- 弹层：打开后依次测三条关闭路径
- 输出：`tests/reports/sweep_<date>.json`（机器读）+ `.md`（人读）+ 截图目录
- 不变量断言：零未捕获 JS 错误 ／ 弹层都能关 ／ 点完页面不白屏 ／ 导航后落在预期页

### Tier 2：AI 分诊 + 行为断言

- 读扫测报告 + 看被标记的截图 → 判断：真 bug ／ 预期行为（如禁用按钮）／ 误报
- 可疑点 → 固化成 `#xxx tap` 行为钩子（点击 → 断言状态变化 → 恢复现场）
- 行为钩子抓「结果不对」，扫测脚本抓「坏掉」，两者互补
- ⚠️ 本项目目前**还没有**行为钩子（`app.js` 无 `location.hash` 测试钩子）——首轮应优先补 `#smoke` 等钩子

## 3. 执行模式

### 手动触发（用户发口令）

1. 读本文件 → 看 §5 进度表，挑未测/待复测的模块（或用户指定的模块）
2. 执行（有 sweep.js 就用，没有就 AI-driven 手动测）
3. 更新 §5 进度表 + 输出本轮报告（发现什么、修了什么、固化了什么钩子）
4. 真 bug 按 §4 闭环

### 定时执行（用户想要时再设，不要自作主张设）

- 用 automation cron（如 `0 3 * * *` 凌晨 3 点）：shell 跑 `node tests/sweep.js` → prompt 让 AI 会话读报告分诊 → **只在发现真问题时通知用户**
- 注意：定时任务在新会话跑，prompt 必须写明「读 D:\d_other\mein-woerterbuch\TEST_PLAN.md 并按其执行」

## 4. Bug 处理流程

1. 发现 → 分诊（真 bug ／ 预期 ／ 误报）
2. 真 bug → 修复 → `node --check` → **真实点击验证**（不是命中测试！）→ commit + push
3. 固化成行为钩子 `#xxx tap`，登记到 AGENT.md 钩子清单（如有）
4. 在 §5 进度表标记「已验证 + 日期」

## 5. 进度追踪（每轮执行后更新此表）

| 模块 | 最近扫测 | 状态 | 备注 |
|---|---|---|---|
| 加载 / 冒烟 | 2026-12-18 | ✅ 已验证 | `#smoke` 钩子 6 项全过：4119 词、15 个核心 DOM、导航 4 项、弹层默认关、词数渲染、0 未捕获错误 |
| 底部导航 4 标签 | 2026-12-18 | ✅ 已验证 | Suche / Lesen / Spiele / Garten 真实鼠标点击，0 报错，页面存活 |
| 弹层 ×5 关闭路径 | 2026-12-18 | ✅ 已验证 + 修复 | ✕ 按钮与遮罩点击双路径全过。**修复**：`gameModal` 原来缺遮罩关闭监听（grammar.js 补上 `closeModalCleanly` 遮罩处理，带 `e.target===gameModal` 守卫）|
| 搜索输入 | 2026-12-18 | ✅ 已验证 | 输入 "haus" → 50 条结果，去抖正常 |
| 不变量（不白屏/不崩） | 2026-12-18 | ✅ 已验证 | 扫测完 body 仍有内容，title 正常 |
| 顶部栏按钮（播客/Stand/统计） | — | ⬜ 待测 | 本轮只测了底部导航，顶部栏 3 个按钮未逐个点 |
| 筛选栏 ×4 | — | ⬜ 待测 | 多选筛选引擎 / 级别单元 / 抽屉 |
| Grammatik 模式 | — | ⬜ 待测 | Satz-Umbau / Tap-the-Mistake / Blitz 等 |
| Garten 照护 / 音乐盒 | — | ⬜ 待测 | 渲染正常（冬夜场景）；**像素月亮呈 L 形**，待真机确认是否 stylized |
| Backup 导入导出 | — | ⬜ 待测 | 往返一致性 |
| 主题切换 | — | ⬜ 待测 | forest/cafe/sakura/night/auto |
| 状态组合（空/有数据） | — | ⬜ 待测 | 首次打开 vs 老用户回访 |
| 音频 | — | ⬜ 待测 | 🔊 播放 / Echo 录音 |
| 穷举点击（`--full`） | — | ⬜ 待测 | sweep.js 已支持 `--full` 参数 |

> 工具已就绪：`tests/sweep.js`（零依赖 CDP 扫测）+ app.js `#smoke` 钩子。下轮建议：顶部栏 3 按钮 + 筛选栏，或直接 `node tests/sweep.js --full` 穷举。

## 6. 已知局限（诚实声明）

- **无头浏览器 ≠ 真 iPhone**：iOS Safari 特有问题（底部工具栏隐藏、滚动回弹、WKWebView 差异、`MediaRecorder` 录音）模拟不了；JS 层 bug 约能抓 90%，剩余靠用户真机反馈。
- **扫测抓「坏」，钩子抓「错」**：点了没反应/崩溃/报错能抓到；「点了但结果不对」需要行为断言覆盖（逐个固化）。
- **音频依赖**：`audio/` 是 `build_vocab.py` 生成的 MP3，无头环境可能加载不到，需 `--no-audio` 构建或 mock。
- 系统权限弹窗（麦克风录音授权）、真实支付等超出范围。

## 7. 首轮（Phase 1）建议范围

1. 建 `tests/sweep.js`（若还没建）+ 补一个 `#smoke` 冒烟钩子（写入 `#smokeResult` DOM，用 `--dump-dom` 检查）
2. 首轮扫：**顶部栏 + 4 个底部标签页 + 全部弹层**（重点测每个弹层的三条关闭路径）
3. 输出第一份报告 → AI 分诊 → 真 bug 修复闭环
4. 后续每轮挑 1–2 个模块，渐进收敛到 §1 全覆盖