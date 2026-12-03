# 「Framed Depth / 框中景深」项目卡片：风格提示词

> 提取自 `03-framed-depth.html` + `shell.css` + `data.js`，数值按代码原样照抄。

## 1. 风格定位
做一组作品集里的**项目卡片**，风格叫 **Framed Depth**。卡片是毛玻璃材质，浮在一层很淡的环境光晕上，光晕是暖橙、砖红、琥珀色，像秋天傍晚的光。每张截图都放在一个**迷你浏览器窗口**里，窗口顶上有三个圆点和地址栏，地址栏显示项目真实的网址。鼠标悬停时，卡片会**跟着指针在 3D 里倾斜**，浏览器窗口**沿 Z 轴从卡片上浮起来**，屏幕上有一道**跟着指针移动的反光**。整体要克制、精致、有分量，不花哨。深色主题为主，浅色主题也要完整支持。

## 2. 颜色 tokens（用 `light-dark()`，一套变量同时管浅色和深色）
```
--page      浅 #fafafa / 深 #0a0a0a
--fg        浅 #171717 / 深 #f5f5f5
--fg-soft   浅 #404040 / 深 #d4d4d4
--fg-muted  浅 #525252 / 深 #a3a3a3
--line      浅 #e5e5e5 / 深 #262626
--accent    浅 #b4321c（砖红）/ 深 #f07a3c（暖橙）
--on-accent 浅 #fff / 深 #0a0a0a
--focus     浅 #1d4ed8 / 深 #8ab4ff
```
- 中性色只用 neutral 灰阶，**全站只有一个强调色**，只用在主按钮上。
- 半透明边框和底色都用黑或白加低 alpha：浅色用 `rgb(0 0 0/.04–.1)`，深色用 `rgb(255 255 255/.05–.1)`。

## 3. 字体
- 标题用 **Space Grotesk**，字重 600，`letter-spacing:-.02em`。区块标题（h2）30px；卡片标题（h3）`22px/1.2`。
- 正文用系统 sans（`ui-sans-serif, system-ui`），`16px/1.5`，开启 `-webkit-font-smoothing:antialiased`。
- 描述 15px，颜色用 `--fg-muted`，加 `text-wrap:pretty`。
- 地址栏用等宽字体 `ui-monospace, SFMono-Regular, Menlo`，大小 11px。

## 4. 布局
- 容器最大宽度 64rem，左右内边距 24px，设成 `container: frame / inline-size`。
- 卡片网格**按容器宽度切换**，不按视口：默认 1 列；容器 ≥620px 时 2 列；≥900px 时 3 列。列宽写 `minmax(0,1fr)`，间距 24px。
- 每个 `<li>` 是 `display:flex; perspective:1100px`，这样同一行卡片等高。
- 卡片内部是纵向 flex，按钮区用 `margin-top:auto` 贴到底部。

## 5. 环境光晕（Ambient glow）
网格外面包一层 `.wrap`（设 `isolation:isolate`），在它的 `::before` 上画三个 radial-gradient，范围比 wrap 大一圈（`inset:-12% -8%`），`z-index:-1`：
- 左上 18% 30%：橙 `rgb(240 122 60)`，浅色 α=.22，深色 α=.20
- 右下 82% 70%：浅色砖红 `rgb(180 50 28/.12)`，深色焦糖 `rgb(146 64 14/.24)`
- 顶部 60% 10%：浅色琥珀 `rgb(250 204 21/.14)`，深色 `rgb(202 138 4/.12)`

每个光斑都在 70% 处淡出成 transparent，所以只剩氛围，看不出具体形状。

## 6. 卡片结构与材质
```
article.card（padding 12px，圆角 --radius:30px）
 ├─ .window   迷你浏览器（圆角 = radius − 8px）
 │   ├─ .chrome  高 30px：三个 9px 圆点 + 居中地址栏（高 18px，圆角 5px）
 │   └─ img      16:10，object-fit:cover
 └─ .body     padding 18px 8px 6px
     ├─ h3 标题
     ├─ p.desc 描述
     ├─ ul.tech  胶囊标签（12.5px，padding 6px 9px，全圆角，有细边框）
     └─ ul.actions 两个并排的全宽按钮
```
- **玻璃要做在 `::before` 伪元素上，不能做在卡片本身**，否则 `backdrop-filter` 会把 3D 压平。具体写法：
  - 背景 `color-mix(in oklab, 浅#fff / 深#171717 40%, transparent)`
  - `backdrop-filter: blur(12px) saturate(1.3)`
  - 1px 边框，α=.08
  - 内高光 `inset 0 1px 0`：浅色白 .9，深色白 .06
  - 再加一层很浅的 `0 1px 2px` 投影
- 窗口底色：浅色 #f4f4f5，深色 #0f0f0f。1px 边框，α=.1。静止时阴影很浅，只有 `0 2px 6px -2px`。
- 交通灯圆点静止时是灰色（浅 #d4d4d4 / 深 #404040）；悬停时在 .3s 内变成 #f87171、#fbbf24、#4ade80。

## 7. 3D 交互（这个风格的核心）
- 卡片设 `transform-style:preserve-3d; transform: rotateX(var(--rx)) rotateY(var(--ry))`。
- 用 JS 监听 `pointermove`，在 rAF 里计算指针在卡片里的位置 x、y（0–1）：
  - `--ry = (x−.5)·2·maxTilt`，`--rx = (.5−y)·2·maxTilt`，maxTilt 默认 **8°**
  - `--gx/--gy = x、y 的百分比`，给反光用
- 跟随指针期间给卡片加 `.tracking` 类，过渡改成 `.1s linear`，跟手不拖。指针离开后，`--rx/--ry` 归零，用 `.6s cubic-bezier(.2,.8,.2,1)` 回弹复位。
- **窗口上浮**：`.card:is(:hover,:focus-within) .window` 做 `translateZ(34px)`，阴影同时加深到：
  `0 30px 50px -20px rgb(0 0 0/40%), 0 8px 16px -8px rgb(0 0 0/24%)`
- **反光**：`.window::after` 放一个 radial-gradient `(60% 80% at --gx --gy, rgb(255 255 255/.55), transparent 60%)`，`mix-blend-mode:soft-light`。只在 `.tracking` 时显示，淡入 .4s。
- 正文区加 `translateZ(.1px)`，防止 3D 下文字发糊或被遮住。
- **触屏不倾斜**（`pointerType==="touch"` 直接返回）。**键盘聚焦只让窗口浮起，不倾斜。**

## 8. 按钮
- 两个按钮平分整行（`flex:1`），最小高度 **44px**，圆角 = radius − 8px，字号 15px，字重 500。
- 次按钮：半透明底色 α=.04/.05，1px 边框；悬停时底色加深到 .08/.1。
- 主按钮：`--accent` 底色，`--on-accent` 文字，字重 600；悬停时变成 `color-mix(in oklab, accent 85%, fg)`。
- 排序：有 Live demo 时它是主按钮，带 ↗ 箭头，箭头放在文字后面；GitHub 是次按钮，图标放在文字前面。没有 demo 时 GitHub 升为主按钮。
- 悬停时箭头 `translate:2px -2px`，用时 .2s。

## 9. 动效参数汇总
| 元素 | 时长 | 曲线 |
|---|---|---|
| 卡片回弹 / 窗口上浮 / 阴影 | .6s | `cubic-bezier(.2,.8,.2,1)` |
| 跟随指针 | .1s | linear |
| 反光、光晕显隐 | .4s | 默认 |
| 交通灯变色 | .3s | 默认 |
| 按钮底色 / 箭头 | .2s | 箭头用同一条曲线 |

## 10. 无障碍与降级
- `prefers-reduced-motion: reduce` 时：去掉所有过渡，不倾斜，窗口不上浮，箭头不位移。
- 外链加 `target="_blank" rel="noopener noreferrer"`，并写完整的 `aria-label`，例如"Open the live demo of X (opens in a new tab)"。
- 浏览器 chrome 标 `aria-hidden`；图片 alt 写成 `Screenshot of {title}`，并写明宽高 1600×1000，防止布局抖动。
- 技术标签列表加 `aria-label="Tech"`。焦点环用 `2px solid var(--focus)`，`offset 2px`。

## 11. 可调参数（CSS 变量，都挂在容器上）
`--tilt:8`（0–15）· `--lift:34px`（0–60）· `--shadow:40%`（0–90）· `--blur:12px`（0–30）· `--glass:40%`（15–100）· `--radius:30px`（10–32）。另外有三个开关：反光、环境光晕、浏览器 chrome。

## 12. 不要做的事
- 不要在卡片本身加 `backdrop-filter`，会把 3D 压平。
- 不要在触屏上倾斜。
- 不要只给悬停态：键盘用户也要能看到窗口浮起。
- 不要加第二个强调色，不要用彩色渐变边框，不要用 emoji 当图标。
- 光晕要淡到几乎察觉不到。不能让它变成彩色背景，抢了截图的注意力。
