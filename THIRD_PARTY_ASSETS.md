# 英伦魔法学院第三方素材清单

更新日期：2026-07-19

所有素材均已下载到 `public/assets/themes/magic-academy/`，运行时不引用外部 URL。项目未使用哈利波特电影截图、官方 Logo、学院徽章、电影配乐或其他官方素材。

## 场景图像

| 本地文件名 | 来源 | 原作者 | 许可证 | 原始页面 | 使用位置 |
| --- | --- | --- | --- | --- | --- |
| `images/crumpled-paper-texture.avif` | Wikimedia Commons | Epicpanda65 | CC0 1.0 | https://commons.wikimedia.org/wiki/File:Crumpled_Paper.png | 日记内页真实纸张褶皱纹理；由原 PNG 压缩为 AVIF 并与羊皮纸色混合 |

CC0 1.0：https://creativecommons.org/publicdomain/zero/1.0/

## 实时数据服务

| 服务 | 用途 | 许可证 / 条款 | 原始页面 | 集成位置 |
| --- | --- | --- | --- | --- |
| Open-Meteo Forecast API | 按用户授权的当前位置读取温度、体感、湿度、风速、降水、天气代码和昼夜状态 | API 数据 CC BY 4.0；当前免费端点用于非商业样板 | https://open-meteo.com/en/docs | `app/api/weather/route.ts` 与世界天气面板 |

Open-Meteo 许可说明：https://open-meteo.com/en/license

## 原创生成场景

| 本地文件名 | 创作方式 | 版权说明 | 使用位置 |
| --- | --- | --- | --- |
| `images/castle-day.avif` | OpenAI 图像生成，原创英伦湖畔魔法学院 | 本项目原创生成资产；未使用哈利波特电影截图、Logo、学院徽章或可识别官方建筑 | 白昼学院、湖面、温室与群山主场景 |
| `images/castle-night.avif` | 基于同一原创构图的夜景编辑 | 与白昼场景同源；新增匿名远景飞行学员、信使鸟、灯船和蓝金魔法光 | 夜晚学院、校园魔法活动、星空与湖面反射 |
| `images/castle-poster.avif` | 白昼原创场景的 960×540 压缩版 | 与 `castle-day.avif` 同源 | 首屏加载 poster |
| `images/interior-hall.avif` | OpenAI 图像生成，原创学院大厅 | 本项目原创生成资产；未使用可识别影视布景 | “城堡大厅”空间场景 |
| `images/interior-classroom.avif` | OpenAI 图像生成，原创天象与草木课程室 | 本项目原创生成资产；未使用可识别影视道具 | “魔法课程表”入口场景 |
| `images/interior-archive.avif` | OpenAI 图像生成，原创环形记忆藏馆 | 本项目原创生成资产；未使用可识别影视道具 | “记忆藏馆”入口场景 |
| `images/interior-bedroom.avif` | OpenAI 图像生成，原创学院私人卧室 | 本项目原创生成资产；未使用可识别影视布景或特许道具 | “魔法日记”入口；窗前书桌、床、壁炉与个人物品 |
| `images/interior-bedroom-desk.avif` | 基于原创卧室的同场景近景生成 | 与 `interior-bedroom.avif` 同源；使用原创无品牌木质魔法杖 | 打开日记后的坐姿桌前视角；纸本、笔墨、魔法杖与窗景 |

## 环境循环与空间声

Mixkit 的音效列表不显示单独作者署名，因此原作者栏如实记录为 “Mixkit contributor（列表未公开署名）”。Mixkit 允许在个人和商业项目中免费使用这些音效，且无需署名。

| 本地文件名 | 来源 / 原曲目名 | 原作者 | 许可证 | 原始页面 | 使用位置 |
| --- | --- | --- | --- | --- | --- |
| `audio/ambient-day-birds.mp3` | Mixkit / Morning birds | Mixkit contributor（列表未公开署名） | Mixkit Sound Effects Free License | https://mixkit.co/free-sound-effects/bird/ | 白昼主环境循环（本地裁剪为 90 秒无缝循环并降为 96 kbps） |
| `audio/ambient-night-owl.mp3` | Mixkit / Owl in a forest | Mixkit contributor（列表未公开署名） | Mixkit Sound Effects Free License | https://mixkit.co/free-sound-effects/bird/ | 夜晚主环境循环 |
| `audio/fireplace-wind.mp3` | Mixkit / Campfire night wind | Mixkit contributor（列表未公开署名） | Mixkit Sound Effects Free License | https://mixkit.co/free-sound-effects/ambience/ | 日记工作区壁炉层 |
| `audio/rain-loop.mp3` | Mixkit / Light rain loop | Mixkit contributor（列表未公开署名） | Mixkit Sound Effects Free License | https://mixkit.co/free-sound-effects/ambience/ | 夜晚低音量天气层 |
| `audio/wind-loop.mp3` | Mixkit / Wind blowing ambience | Mixkit contributor（列表未公开署名） | Mixkit Sound Effects Free License | https://mixkit.co/free-sound-effects/wind/ | 白昼低音量风声层 |
| `audio/distant-bells.mp3` | Mixkit / Sanctuary or cathedral big bells | Mixkit contributor（列表未公开署名） | Mixkit Sound Effects Free License | https://mixkit.co/free-sound-effects/public-places/ | 远钟素材；预留给定时世界事件 |

## UI 音效

| 本地文件名 | 来源 / 原曲目名 | 原作者 | 许可证 | 原始页面 | 使用位置 |
| --- | --- | --- | --- | --- | --- |
| `audio/ui-hover.mp3` | Mixkit / Cool interface click tone | Mixkit contributor（列表未公开署名） | Mixkit Sound Effects Free License | https://mixkit.co/free-sound-effects/click/ | 导航 hover |
| `audio/ui-open.mp3` | Mixkit / Opening software interface | Mixkit contributor（列表未公开署名） | Mixkit Sound Effects Free License | https://mixkit.co/free-sound-effects/click/ | 页面/入口打开 |
| `audio/parchment-unroll.mp3` | Mixkit / Single book paging | Mixkit contributor（列表未公开署名） | Mixkit Sound Effects Free License | https://mixkit.co/free-sound-effects/page/ | 羊皮卷展开 |
| `audio/page-turn.mp3` | Mixkit / Page turn single | Mixkit contributor（列表未公开署名） | Mixkit Sound Effects Free License | https://mixkit.co/free-sound-effects/page/ | 翻页、关闭工作区 |
| `audio/quill-writing.mp3` | Mixkit / Typewriter soft click | Mixkit contributor（列表未公开署名） | Mixkit Sound Effects Free License | https://mixkit.co/free-sound-effects/click/ | 羽毛笔落笔反馈 |
| `audio/wax-seal-save.mp3` | Mixkit / Gear metallic lock sound | Mixkit contributor（列表未公开署名） | Mixkit Sound Effects Free License | https://mixkit.co/free-sound-effects/click/ | 火漆印章保存反馈 |
| `audio/day-night-toggle.mp3` | Mixkit / Modern technology select | Mixkit contributor（列表未公开署名） | Mixkit Sound Effects Free License | https://mixkit.co/free-sound-effects/click/ | 昼夜切换 |
| `audio/theme-switch.mp3` | Mixkit / Transition windy swoosh | Mixkit contributor（列表未公开署名） | Mixkit Sound Effects Free License | https://mixkit.co/free-sound-effects/wind/ | 世界入口 / 开启声音反馈 |

Mixkit 音效许可：https://mixkit.co/license/#sfxFree

## 当前未采用的资产

- 未找到能明显提升本场景、同时保持原创世界观与低首屏成本的学院专用 GLB/GLTF；本样板因此采用实景图像、DOM、Canvas 等价的 CSS 粒子层与 2.5D 视差混合方案，没有放置占位模型路径。
- 未采用全屏视频或 HDRI；当前双 AVIF 场景已承担白昼/夜晚的完整构图，避免额外首屏带宽。
- `distant-bells.mp3` 已本地收录但未做高频自动触发，避免环境声干扰用户；后续可由世界时间事件低频播放。
