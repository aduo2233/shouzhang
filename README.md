# 艾尔登霍尔·英伦魔法学院电子手帐

一个沉浸式的私人电子手帐：在原创的湖畔魔法学院世界中写日记、记心情、添加标签和照片，再通过时光簿、月视图和周视图回顾生活。

![艾尔登霍尔魔法学院白昼场景](./public/assets/themes/magic-academy/images/castle-poster.avif)

## 功能特点

- 原创的白昼/夜晚魔法学院场景，包含大厅、课程室、记忆藏馆和私人卧室
- 手帐的新建、编辑、删除、心情、标签与照片管理
- 时光簿、月历和周视图
- 可调节的雨雪效果、环境音和交互音效
- 在用户主动授权后，使用 Open-Meteo 同步当地天气与昼夜
- Cloudflare D1 保存文字记录，R2 保存照片
- 本地开发数据、环境变量、密钥和开发截图默认不进入 Git

## 快速开始

### 1. 准备环境

- Node.js `22.13.0` 或更高版本
- npm
- Git

### 2. 获取代码

```bash
git clone https://github.com/aduo2233/shouzhang.git
cd shouzhang
npm install
```

### 3. 启动本地版

```bash
npm run dev
```

浏览器打开 [http://localhost:4317](http://localhost:4317)。首次读取手帐时会自动创建所需数据表，不需要手动导入 SQL。

如果 `4317` 端口已被占用，可改用其他端口：

```bash
npx vinext dev --port 4318
```

### 4. 验证项目

```bash
npm run lint
npm test
```

`npm test` 会先执行生产构建，再运行项目的行为测试。

### 5. 本地生产预览

```bash
npm start
```

`npm start` 会先执行生产构建，再用 Wrangler/workerd 加载 `dist/` 中的产物（与线上一致的运行时，并带本地 D1/R2 模拟），同样监听 [http://localhost:4317](http://localhost:4317)。日常开发仍用 `npm run dev`；不需要预览时用 `Ctrl+C` 停止即可，避免服务长期挂后台。

## 使用流程

1. 进入学院世界，可从画面中的入口前往大厅、课程室、记忆藏馆或私人卧室。
2. 点击“写下今日手帐”或从书桌进入日记工作区。
3. 选择日期和心情，填写标题、正文和标签；每篇最多上传 6 张图片，单张不超过 12 MB。
4. 保存后，记录会写入 D1，照片会写入 R2。
5. 从顶部切换“时光簿”、“月视图”或“周视图”，查看和编辑历史记录。
6. 在天气面板中可手动调节雨雪；只有点击当地天气并授予位置权限后，才会请求实时天气。

## 数据与隐私

### 数据保存在哪里

- 本地开发：D1/R2 的模拟数据保存在项目内的 `.wrangler/` 目录中。
- 生产环境：日记文字和元数据保存在你绑定的 Cloudflare D1，照片保存在你绑定的 Cloudflare R2。
- 浏览器：昼夜、音量和雨雪等界面偏好保存在 `localStorage`。当前代码不会把用户位置写入 Git 或手帐数据库。

`.gitignore` 已默认排除：

- `.env*` 和 `.dev.vars*`
- `.wrangler/`、本地 SQLite/DB 文件
- `*.pem`、`*.key`、`*.p12`、`*.pfx`
- `screenshots/`、构建产物和依赖目录

请不要在源码中硬编码 API Key、访问令牌、真实姓名、邮箱、日记文字或个人照片。如需使用凭据，放在本地 `.env.local` / `.dev.vars` 或部署平台的 Secret 管理中。

### 天气定位说明

当用户主动启用“当地天气”时，浏览器会请求定位权限。经纬度会发送到项目的 `/api/weather` 路由，该路由再向 Open-Meteo 请求天气数据。如果不授权，手动天气效果仍可正常使用。

## 部署配置

项目需要两个运行时绑定：

| 绑定名 | 类型 | 用途 |
| --- | --- | --- |
| `DB` | Cloudflare D1 | 日记、标签、心情和照片索引 |
| `MEDIA` | Cloudflare R2 | 用户上传的照片文件 |

`.openai/hosting.json` 声明了这两个绑定，本地开发由 Vite/Cloudflare 插件模拟它们。如果部署到其他 Cloudflare 平台，需在对应项目中创建 D1 数据库与 R2 存储桶，并使用相同的绑定名。

生产构建：

```bash
npm run build
npm run start
```

仓库当前没有独立的 `wrangler.jsonc`，因此不要在未配置 D1/R2 的情况下直接执行通用 Cloudflare 部署命令。

## 公开分享前的安全检查

每次提交前建议依次执行：

```bash
git status --short
git diff --check
git diff --cached --name-only
git status --ignored --short
```

确认暂存列表中不包含 `.env`、`.dev.vars`、`.wrangler`、数据库、截图或个人照片，再执行 `git commit` 和 `git push`。如果凭据曾经进入过 Git 历史，仅在当前版本删除是不够的：应先立即废止/轮换凭据，再单独处理历史。

## 常用命令

| 命令 | 作用 |
| --- | --- |
| `npm run dev` | 在 `4317` 端口启动本地开发服务 |
| `npm run lint` | 执行 ESLint 检查 |
| `npm run build` | 生成生产构建 |
| `npm test` | 构建并运行行为测试 |
| `npm run start` | 启动构建后的版本 |
| `npm run db:generate` | 在修改 Drizzle schema 后生成迁移 |

## 项目结构

```text
app/                         Next/vinext 页面与 API 路由
app/api/entries/             手帐记录的读写接口
app/api/photos/              R2 照片读取接口
app/api/weather/             Open-Meteo 天气代理
app/theme/                   主题和声景管理
db/                          Drizzle schema 与 D1 连接
drizzle/                     SQL 迁移
public/assets/themes/        本地场景图、纸张纹理和音效
tests/                       行为测试
worker/                      Cloudflare Worker 入口
```

## 素材与许可

场景图、音效、纸张纹理和天气数据的来源及许可说明见 [`THIRD_PARTY_ASSETS.md`](./THIRD_PARTY_ASSETS.md)。项目未使用《哈利·波特》影片截图、官方 Logo、学院徽章或电影配乐。

项目代码采用 [MIT License](./LICENSE)。第三方图片、音效、纹理与天气数据仍分别适用 [`THIRD_PARTY_ASSETS.md`](./THIRD_PARTY_ASSETS.md) 中标注的许可或条款，不因代码采用 MIT 而改变。

## 技术栈

Next.js 16 · React 19 · TypeScript · vinext · Vite · Cloudflare Workers · D1 · R2 · Drizzle ORM
