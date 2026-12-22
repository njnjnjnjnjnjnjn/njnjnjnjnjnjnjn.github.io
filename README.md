# 我的博客

用 Hugo + PaperMod 搭的静态博客，托管在 GitHub Pages。

## 文件夹说明

整个 `blog` 文件夹就是你的博客，现在放在 `F:\blog`。可以整个搬到别的位置，搬的时候把 `.git` 文件夹一起带走，搬完照样能预览。

| 位置 | 干什么的 |
| --- | --- |
| `content/posts/` | 文章，一篇一个 `.md` 文件；带图片的文章用文件夹装，例如 `shu-he-er-cha-shu/` |
| `content/about.md` | 「关于」页面 |
| `static/images/` | 图片放这里 |
| `hugo.toml` | 站名、首页文案、菜单、GitHub 用户名 |
| `themes/PaperMod/` | 主题，不用动 |
| `.hugo-bin/` | 本地预览用的 Hugo 程序，不上传 GitHub |
| `public/` | 构建产物，自动生成，不用管 |
| `start-preview.bat` | 双击本地预览，自动打开浏览器 |
| `new-post.bat` | 双击新建一篇文章 |
| `文章模板.md` | 技术文章模板，复制到 `content/posts/` 改名后使用 |

## 写一篇文章

1. 双击 `new-post.bat`，输入文件名（英文或拼音，例如 `data-analysis-week1`）
2. 自动用记事本打开，里面已经按文章模板填好了 front matter 和正文骨架
3. 双击 `start-preview.bat`，浏览器自动打开 `http://127.0.0.1:1313`
4. 保存文件，浏览器刷新就是最新效果

也可以用 Typora 打开根目录的 `文章模板.md`，复制一份到 `content/posts/` 改文件名后写，再把里面的提示注释和占位内容删掉。

模板的正文骨架是：背景 / 核心概念 / 它是怎么工作的 / 实战示例 / 常见问题 / 总结 / 参考资料，不需要的小节可以直接删。`draft: false` 表示写完提交后就会发布，想先放着不发就改成 `draft: true`。

文章开头那段（front matter）：

```yaml
---
title: "文章标题"
date: 2026-12-23
summary: "列表页显示的一句话摘要"
tags: ["标签A", "标签B"]
categories: ["栏目名"]
cover:
  image: "/images/xxx.jpg"
  alt: "封面图说明"
---
```

## 栏目和标签

- `categories` 是**栏目**：一篇文章可以归到一个栏目，比如 `categories: ["计算机408"]`。首页的「栏目」卡片、顶部「栏目」页面和每篇文章底部的栏目按钮都会自动生成和统计
- `tags` 是**标签**：比栏目更细，一篇文章可以有多个，比如 `tags: ["数据结构", "408", "树与二叉树"]`
- 想开新栏目，不用建文件夹，直接在文章的 `categories` 里写一个新名字就行

首页的「文章热力图」按文章发布日期自动统计，过去一年里哪一天发了文章，对应的格子就会变绿，点绿色格子可以直接打开当天的文章。右侧栏的日期和日历按访客电脑的本地时间显示。

## 题解（/solutions/）

算法题解单独放在 `content/solutions/`，不会混进博客的文章、栏目和标签。每道题一个文件夹，路径格式用 `<平台>-<题号>-<英文短名>`，例如：

```text
content/solutions/leetcode-1-two-sum/index.md
```

文章开头必须按这个格式写 front matter：

```yaml
---
title: "两数之和"
date: 2026-12-23T03:00:00+08:00
draft: false
platform: "LeetCode"          # LeetCode / 洛谷 / Codeforces / AtCoder / AcWing ...
problem_id: "1"
difficulty: "简单"            # 简单 / 中等 / 困难
topics: ["数组", "哈希表"]     # 算法知识点标签
languages: ["C++", "Python"]
time_complexity: "O(N)"
space_complexity: "O(N)"
source_url: "https://leetcode.cn/problems/two-sum/"
summary: "一句话概括思路"
---
```

- 双击 `new-solution.bat` 可以按模板新建一道题
- 正文建议固定用这几个标题：`## 题目描述`、`## 示例`、`## 思路`、`## 代码`、`## 复杂度分析`、`## 易错点 / 总结`，题解目录会自动生成
- `topics` 会生成总览页的标签筛选项和题目卡片标签，并自动累加到算法能力雷达；标签要映射到哪个维度，在 `data/algorithm_skills.yaml` 里改
- `source_url` 会生成「在 LeetCode 打开原题」按钮，详情页右侧和底部都有入口，新标签页打开
- `summary` 写「思路结论」而不是复述题面，它会显示在详情页标题下方和总览卡片上
- 新的 `platform` 名字不用改代码就能出现在平台筛选里；`difficulty` 控制卡片难度颜色和筛选
- 原始 md 里像 `**难度：** 简单`、`**标签：** 数组、哈希表` 这样写在开头的，导入时会转成上面的字段
- `languages` 多于一种时，相邻的不同语言代码块会自动合并成一个带顶部标签页的代码框（比如 `C++ | Python`），点击标签切换；同一页的代码框会同步切到同一个语言偏好并记住选择。`text` 示例块不会进标签页
- 同一个方法要放多种语言的代码时，把代码块紧挨着写在前面，再写「复杂度分析」，这样才会合并到同一个标签栏里；不同语言代码之间不要夹别的正文
- 详情页可以给题目标记「待复习 / 已掌握 / 二刷」，标记存在当前浏览器的 localStorage 里，只在当前设备生效，不上传、不跨设备同步；再点一次同一个状态可以取消。总览页卡片和筛选栏的「状态」会跟着显示
- 总览页的「刷题足迹」按题解的发布日期点亮热力图；「相关题目」自动列出和当前题有共同 `topics` 的其他题解，题少时不显示

### 浏览器本地学习功能

下面这些数据只存在当前浏览器的 localStorage 里，不上传到 GitHub、不同设备不同步，清浏览器数据会丢：

- 学习状态（待复习 / 已掌握 / 二刷）、收藏、自定义题单
- 题解页底部的「我的笔记 · 错题本」：输入自动保存，可复制成 Markdown 贴回 GitHub
- 最近浏览、最近搜索、代码字号和自动换行偏好

总览页题目列表底部有「本地学习数据」说明和操作区：逐项列了本地保存的内容（学习状态、题解笔记、收藏的题目、自定义题单、最近浏览/搜索/代码偏好、关于页规划）。可以「下载备份 .json」（可再导入恢复，备份包含关于页规划）、「下载汇总 .md」（自动生成一份可读的 Markdown 汇总并下载，包含状态、收藏、题单、笔记、偏好和规划）、导入备份，以及复制全部题解笔记的 Markdown。换电脑或清浏览器前记得先下载备份。

「关于」页面有「我的规划」：可以添加多个规划，简单上下排列。每个规划顶部可以直接改名称，正文用 Markdown 写（支持标题、待办列表、表格、代码块、链接、加粗等），有「编辑 / 预览」两种模式，自动保存到当前浏览器（localStorage 键名 `dsh-about-plans`，旧版单规划数据会自动迁移）。每个规划可以复制 Markdown、下载单个 `.md` 或删除；顶部「下载全部 .md」会按「一个规划一个文件」下载（文件名用规划名称），Chrome/Edge 还支持「保存全部到文件夹」直接写入你选的目录。建议把导出的规划文件存到 `F:\规划\` 或文档目录，不要放进 `content/`，避免被当成文章发布。内容不会自动同步到其他设备或 GitHub。

## 插图

图片放进 `static/images/`，文章里写：

```markdown
![图片说明](/images/图片文件名.jpg)
```

带图注：

```markdown
{{< figure src="/images/图片文件名.jpg" alt="图片说明" caption="图注文字" >}}
```

封面图在文章开头的 `cover.image` 里填 `/images/图片文件名.jpg`。JPG/PNG 会自动压缩，SVG 不压缩。

如果笔记里的图片是 `<img src="./assets/xxx.svg">` 这种写法，就像 `content/posts/shu-he-er-cha-shu/` 那样：新建一个文件夹，里面放 `index.md`，再把它引用的图片放进同目录的 `assets/`，原样拷过来就能显示。

## 数学公式

行内公式用 `$...$`，独立公式用 `$$...$$`，构建时由 Hugo 内置的 KaTeX 渲染成静态页面，不用联网加载脚本。样式和字体在 `static/vendor/katex/`。

中文放在公式里时建议用 `\text{}`，例如 `$\boxed{\text{树}}$`。

## 发布到 GitHub Pages（第一次）

1. 登录 GitHub，新建公开仓库，名字是 `njnjnjnjnjnjnjn.github.io`
2. `hugo.toml` 里的站点地址和用户名已经填好（`njnjnjnjnjnjnjn`）
3. 把 `blog` 文件夹推到仓库的 `main` 分支（`.hugo-bin`、`public`、`.cache` 已被忽略）
4. 打开仓库 Settings → Pages → Build and deployment → Source，选 **GitHub Actions**
5. 推上去后等 Actions 跑完，访问 `https://njnjnjnjnjnjnjn.github.io`

之后写文章就是：写完保存 → `git add .` → `git commit -m "新文章"` → `git push`，一两分钟后自动更新。

## 改设置

站名、首页文案、简介、菜单都在 `hugo.toml`，改完刷新预览即可。

## 阅读进度

文章页右侧栏顶部是独立的圆环「阅读进度」卡片，按正文滚动位置显示百分比和预计剩余时间；窄屏没有右侧栏时，底部中间会出现「已读 XX%」的小胶囊。进度按正文起止位置计算，正文滚到底为 100%。顶部导航栏固定悬浮并带毛玻璃效果。

## 页面背景图

首页、文章详情、文章列表、栏目、标签、关于、搜索分别配了不同的壁纸，全部压成了 WebP 放在 `static/images/`，深浅色主题下卡片都是半透明毛玻璃效果。当前分配：

| 页面 | 背景文件 |
| --- | --- |
| 首页 | `bg-6ljzw6.webp` |
| 文章详情 | `bg-e839ql.webp` |
| 文章列表 | `bg-5yw587.webp` |
| 栏目 | `bg-yq2y1x.webp` |
| 标签 | `bg-gwvxmq.webp` |
| 搜索 | `bg-3q339v.webp` |
| 关于 | `bg-1qwjvw.webp` |
| 404 | `bg-852erk.webp` |
| 题解总览 | `bg-9dwr8x.webp` |
| 题解详情 | `bg-ey8xj8.webp` |

每张图都有对应的 `-1280.webp` 小图给手机用。想换哪个页面的图，改 `layouts/baseof.html` 里对应的 `$bg` 文件名即可。
