# 性能优化修改记录

日期：2026-07-19
依据：codex 对项目的资源占用分析报告（前端渲染与启动方式优化建议）

## 0. 优化前处置：停止本地服务

- 停止本项目运行约 6.5 小时的 `vinext dev`（PID 84936，端口 4317）及其子进程 workerd（PID 84959）。
- 端口 3000 属于「财务项目」的 next-server、端口 18789 是 openclaw gateway，与本项目无关，未做处理。

## 1. 拆分首页渲染边界

问题：`app/page.tsx` 是 1070 行的单客户端组件，日记输入每敲一个字都会重渲染整个魔法世界（约 60 个动画元素），天气粒子数组每次渲染都重新生成。

修改：

- 新增 `app/components/world-scene.tsx`：`WorldSceneView`（`memo`）承载整个 `.world-scene` 场景层；内部 `WeatherParticles`（`memo`）用 `useMemo` 生成粒子数组，只有天气参数变化才重算。
- 新增 `app/components/journal-editor.tsx`：书写视图，日期/标题/正文/心情/标签/照片等输入状态下沉到组件内部，打字不再触发 `Home` 重渲染。
- 新增 `app/components/memories-workspace.tsx`：时光簿/月视图/周视图，编辑草稿、标签筛选、日历锚点状态下沉；月历/周日历数组只在对应视图内计算。
- 新增 `app/components/tag-input.tsx`：`TagInput`、`NewPhotoPreviews` 两个共享表单组件。
- 新增 `app/lib/journal.ts`：共享类型（`Entry`/`Photo`/`EditDraft`）、常量（`moods`/`builtInTags`/`weekDayNames`）、日期工具函数和 `compressPhoto`。
- `app/page.tsx` 降至约 470 行：保留全局状态（日记列表、场景、昼夜、天气、声音设置）、effects 和顶层布局；`type WorldScene` 等类型仍在此定义并导出。

## 2. 首屏动画减负与双图预载

修改（`app/globals.css`、`app/components/world-scene.tsx`、`app/page.tsx`）：

- 新增暂停规则：工作区打开（`.workspace-open`）时暂停 `.world-scene` 与 `.ambient-scene` 内全部装饰动画；页面隐藏（`.page-hidden`，由 `visibilitychange` 驱动）时暂停全页动画。
- 低性能设备天气粒子上限从 24 降到 12；默认天气密度从 28 降到 16（低密度，保留下雪氛围）。
- 昼夜两张大图：只有当前时段的图设置 `priority` 首屏加载；另一张延迟 1.6 秒（浏览器空闲后）再挂载；intro 加载进度只等待当前时段图。
- 移除 3 处 `blur(.15px/.2px)` 的亚像素 backdrop-filter（视觉上无差别，保留 `saturate(...)` 部分）。

## 3. 音频链路

修改（`app/page.tsx`、`app/theme/soundscape-manager.ts`）：

- 原来单个 effect 在任何设置变化（纸张样式、天气密度等）时都会调用 `setEnabled()` 并重启音量渐变；现拆分为：localStorage 持久化一个 effect，`setWorldTime` / `setWorkspaceOpen` / `setVolume` / `setEnabled` 各自独立的 effect，`setEnabled` 只在声音开关变化时调用。
- `soundscape-manager.ts`：`syncAmbient` 在声音关闭且尚未创建任何音频对象时直接返回，不再创建 5 个环境音频实例、不启动 `requestAnimationFrame`。
- `setVolume` 增加 80ms 节流（带尾随调用），拖动音量滑杆不再每帧重启渐变流程。

## 4. 修复生产启动

问题：`npm start`（`vinext start`）报 `ERR_UNSUPPORTED_ESM_URL_SCHEME: Received protocol 'cloudflare:'`，因为 Node 直接加载了含 `import { env } from "cloudflare:workers"` 的 `dist/server/index.js`，本地只能长期挂开发模式。

修改（`package.json`）：

- `"start"` 改为 `npm run build && wrangler dev --config dist/server/wrangler.json --port 4317`，用 workerd（与线上一致的运行时）加载构建产物，并带本地 D1/R2 模拟。
- 冒烟结果：`GET /` 200（SSR HTML 完整）、`POST /api/entries` 201、`GET /api/entries` 200、`DELETE /api/entries/:id` 200；workerd 常驻内存约 51MB（原开发模式编译后约 297MB）。
- README 新增「本地生产预览」一节。

## 5. 数据库请求

修改（`app/api/entries/route.ts`）：

- 建表/建索引从「每个请求 4 条语句」改为每个 worker isolate 只执行一次（模块级 Promise 缓存，失败自动重试）；新环境首次请求仍自动建表，行为与 README 描述一致。
- `GET` 的日记-照片组装从 `日记数 × 照片数` 的过滤嵌套改为先构建 `entryId -> photos` Map 的线性查找。

## 6. 冗余清理

删除：

- `public/og.png`（2.2MB，metadata 实际使用 `castle-day.avif`）
- `public/file.svg`、`public/globe.svg`、`public/window.svg`（脚手架残留，无引用）
- `app/components/ThemePanel.tsx`（旧主题面板，无任何页面导入）
- `examples/d1/`（脚手架示例，不参与运行）
- `db/index.ts`（仅被 examples 引用；路由均使用原生 `env.DB`）
- `.vinext/fonts/` 过期缓存：vinext 的 `writeBundle` 会把该缓存目录全部拷入产物，是 213 个字体文件（约 10.2MB）的来源；应用本身只用系统字体。

CSS（`app/globals.css`）：

- 删除 24 个无对应 `data-theme` 属性的 `[data-theme="meadow|academy|forest|shanhai|fengyi"]` 选择器。
- 删除 ThemePanel 时代的死样式：`.theme-control/.theme-trigger/.theme-popover/.theme-grid/.theme-preview/.setting-*/.segmented-control/.sound-setting/.switch/.panel-actions`、`.date-chip`、`[data-motion]`、`.sidebar-collapsed` 与 `.focus-mode` 正向规则（媒体查询中 `:not(.sidebar-collapsed)` 的响应式规则保留）。
- 文件从 82.5KB 降至 73.2KB。

依赖：

- 移除 Tailwind：构建产物确认仅使用其 preflight/主题层，已将 v4.2.1 编译产物原样内联到 `globals.css` 顶部，新构建 CSS 与旧产物逐条比对关键重置规则一致；删除 `postcss.config.mjs`，卸载 `tailwindcss`、`@tailwindcss/postcss`。
- `drizzle-orm` 从 dependencies 移入 devDependencies（仅 `db/schema.ts` + drizzle-kit 生成 migration 使用，运行时不加载）。

音频：

- `public/assets/themes/magic-academy/audio/ambient-day-birds.mp3` 从 7.0MB（210 秒 / 250kbps）裁剪为 90 秒无缝循环（首尾 4 秒交叉淡化，96kbps），现为 1.08MB；`THIRD_PARTY_ASSETS.md` 已备注处理方式。

## 7. 测试同步

修改（`tests/rendered-html.test.mjs`）：

- 数据流断言改指 `journal-editor.tsx` / `memories-workspace.tsx` / `tag-input.tsx`；场景断言改指 `world-scene.tsx`；保留在 `page.tsx` 的断言不变。
- 修正一条改动前就失败的断言：天气层选择器实际为 `:not([data-scene="grounds"]):not([data-scene="desk"]) .weather-layer`（desk 窗外天气例外），原断言未包含 desk 例外。

## 8. 验证结果

| 项目 | 结果 |
|---|---|
| `npm run lint` | 通过，无警告 |
| `node --test tests/rendered-html.test.mjs` | 2/2 通过 |
| `npm run build` | 通过 |
| `dist/client` 体积 | 28MB → 5.8MB |
| 产物字体文件 | 213 个（10.2MB）→ 0 |
| 生产 CSS | 76KB → 64KB，preflight 规则完整 |
| 开发模式冒烟 | `GET /`、`/api/entries`、静态图/音频均 200 |
| 生产预览冒烟（`npm start` 同命令） | SSR 200；日记 POST/GET/DELETE 全通；workerd 约 51MB |

验证后已停止全部本项目服务，无端口残留。优化前 `app/page.tsx`、`app/globals.css` 的未提交改动均完整保留，本次修改在其基础上进行。
