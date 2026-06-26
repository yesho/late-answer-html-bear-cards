# late-answer-html-bear-cards

一个用于生成“小红书竖版图文卡片”的 Codex Skill。

它服务于「迟到的答案」系列：把一篇概念寓言、知识故事或长文，拆成 8-12 张适合小红书发布的中文图文卡片。整体思路是：**插图交给图像生成，文字和排版交给 HTML/CSS，最终用 Playwright 截图导出 PNG**。

这样做的核心目的，是让中文正文保持清晰、可控、可修改，而不是把整张卡片一次性交给图片模型生成。

## 适合做什么

- 把一篇文章改造成小红书图文轮播
- 生成 3:4 竖版知识卡片
- 保持固定栏目视觉风格
- 让每页都有统一的小熊角色插图
- 避免 AI 图片中文字错误、糊字、错字
- 用 HTML/CSS 做可复用、可校验的卡片排版

默认输出尺寸是 `1242 x 1660`，适合小红书图文发布。

## 工作流

```text
文章 / 故事
  -> 页面策划
  -> 每页小熊插图
  -> HTML/CSS 卡片
  -> Playwright 截图
  -> PNG 成品
```

推荐节奏是 10 页：

1. 封面：社交平台钩子
2. 铺垫：故事世界
3. 第一次失败 / 错误直觉
4. 反馈信号
5. 重复局部调整
6. 转折：角色意识到问题
7. 揭示：概念名和定义
8. 机制：过程、公式或结构
9. 映射：故事元素对应概念元素
10. 收束：最终洞察和现实意义

## 目录结构

```text
late-answer-html-bear-cards/
  SKILL.md
  README.md
  LICENSE
  ASSETS_LICENSE.md
  agents/
    openai.yaml
  assets/
    bear-character-reference-v1.png
    templates/
      cover-card.html
      body-card.html
  references/
    html-card-workflow.md
  scripts/
    render-html-cards.mjs
    validate-html-cards.mjs
```

关键文件说明：

- `SKILL.md`：Codex Skill 的主说明文件
- `references/html-card-workflow.md`：更详细的生成流程和排版要求
- `assets/bear-character-reference-v1.png`：小熊角色参考图
- `assets/templates/cover-card.html`：封面卡片模板
- `assets/templates/body-card.html`：内页卡片模板
- `scripts/render-html-cards.mjs`：把 `.xhs-card` 截图导出为 PNG
- `scripts/validate-html-cards.mjs`：检查尺寸、文字溢出、图片缺失和明显遮挡

## 使用方式

### 1. 准备 HTML

可以复制模板到你的输出目录：

```text
dist/<slug>-html-bear/pages/01.html
dist/<slug>-html-bear/pages/02.html
...
```

也可以把所有页面写进一个 `deck.html`，每一页使用一个 `.xhs-card` 元素。

每个卡片建议包含：

```html
<section class="xhs-card" data-page="01/10" data-filename="01.png">
  ...
</section>
```

`data-filename` 只能是普通文件名，例如 `01.png`。脚本会拒绝 `../evil.png`、绝对路径、盘符路径等不安全写法。

### 2. 渲染 PNG

```bash
node <skill-dir>/scripts/render-html-cards.mjs <deck-or-page.html> <output-dir>
```

示例：

```bash
node ./scripts/render-html-cards.mjs dist/example-html-bear/pages/deck.html dist/example-html-bear
```

脚本会截图每一个 `.xhs-card` 元素，并按以下优先级命名：

1. `data-filename`
2. `data-page`
3. 页面顺序，例如 `01.png`

### 3. 校验布局

```bash
node <skill-dir>/scripts/validate-html-cards.mjs <deck-or-page.html>
```

校验内容包括：

- 卡片是否为 `1242 x 1660`
- 是否有文字溢出卡片
- 是否有文字和 `.visual-panel` 明显重叠
- 是否有图片加载失败

通过时会输出：

```text
validation ok
```

## 依赖

需要 Node.js 和 Playwright。

如果当前项目没有安装 Playwright，可以安装：

```bash
npm install -D playwright
```

脚本会优先加载本地 `playwright`。在 Codex 环境里，也会尝试使用常见的内置运行时路径。

如果 Chromium 无法自动定位，可以设置：

```bash
PLAYWRIGHT_NODE_MODULES=<path-to-node_modules>
PLAYWRIGHT_CHROMIUM_EXECUTABLE=<path-to-chrome-or-headless-shell>
```

## 设计原则

### 文字必须由 HTML 渲染

不要让图片模型直接生成整张中文卡片。图片模型适合生成小熊插图，但不适合稳定渲染大量中文正文。

### 每页插图要新生成

可以使用 `assets/bear-character-reference-v1.png` 作为角色参考，但最终发布页里的小熊插图应根据当前文章重新生成，不要复用其他文章的成品插图。

### 视觉面板保持简单

默认 `.visual-panel` 里只放一个小熊/场景图片和少量说明文字。不要随意塞复杂图表、节点线框、装饰性电路、坐标轴等元素，除非这页确实需要图解。

### 先改 HTML/CSS，再重截图

如果排版失败，优先修改 HTML/CSS，然后重新截图。只有在小熊插图本身不合适时，才重新生成插图。

## 输出建议

推荐输出结构：

```text
dist/<slug>-html-bear/
  01.png
  02.png
  ...
  pages/
    deck.html
  assets/
    01-bear.png
    02-bear.png
    ...
  page-plan.md
  post-copy.md
```

## 开源说明

- 代码、模板、脚本和文字文档使用 MIT License，见 `LICENSE`
- 小熊参考图的说明见 `ASSETS_LICENSE.md`
- 使用图片生成服务得到的最终插图或卡片，请根据对应模型、服务和发布场景自行确认授权与署名要求

## 安全说明

`render-html-cards.mjs` 会读取 HTML 中的 `data-filename` 作为输出文件名。为了避免路径穿越，脚本只接受普通 PNG 文件名，并拒绝：

- 绝对路径
- Windows 盘符路径
- `../` 父目录跳转
- `/` 或 `\` 路径分隔符
- 常见保留字符

也就是说，`data-filename="01.png"` 是合法的，`data-filename="../01.png"` 会被拒绝。
