# TSL Live Overlay

一个面向 Minecraft 直播的 OBS 浏览器叠加层，基于 Next.js、React、TypeScript 和 Tailwind CSS 构建。

页面针对 `1920 × 1080` 直播画面设计，使用透明背景，在左上角显示 Minecraft 服务器在线状态、北京时间和轮换公告。视觉与 TSL 官网同源（《明日方舟：终末地》式工业 HUD：冷白表面、深炭品牌块、一抹杏橘高光），等比缩到 `1280 × 720` 时文字与数字仍清晰可读。

## 功能

- Minecraft Java 版服务器状态和在线人数查询（每 15 秒；区分「在线 / 连接中 / 离线」，未知人数显示 `--`，不伪造 0）
- 北京时间实时显示（每秒，整秒对齐）
- 从 `public/notices.txt` 按行读取并每 6 秒轮换公开公告
- 透明背景与 OBS 浏览器来源适配
- 首页自动跳转至 `/live-overlay`

## 环境要求

- Node.js 20.9 或更高版本
- npm

## 本地运行

1. 安装依赖：

   ```bash
   npm install
   ```

2. 复制环境变量示例：

   ```bash
   cp .env.example .env.local
   ```

3. 在 `.env.local` 中填写 Minecraft 服务器地址：

   ```bash
   MINECRAFT_SERVER_ADDRESS=mc.example.com
   ```

   地址可包含端口，例如 `mc.example.com:25565`。`.env.local` 已被 Git 忽略，不会上传到仓库。服务器地址只在服务端使用，`/api/server-status` 只向浏览器返回 `online`、`onlinePlayers`、`maxPlayers`、`checkedAt`；未配置时一律返回离线。

4. 按需编辑 `public/notices.txt`。该文件会被浏览器直接读取，因此只应填写适合公开展示的内容。

5. 启动开发服务器：

   ```bash
   npm run dev
   ```

6. 打开 [http://localhost:3000/live-overlay](http://localhost:3000/live-overlay)。

## OBS 设置

开播请用生产模式（`npm run build && npm run start`）；`npm run dev` 只用于本地调试，开发模式会在画面左下角显示 Next.js 开发指示器。

在 OBS 中添加“浏览器”来源：

- URL：`http://localhost:3000/live-overlay`
- 宽度：`1920`
- 高度：`1080`
- 建议勾选“场景变为活动状态时刷新浏览器”
- 直播画布是 `1280 × 720` 时，浏览器来源仍保持 `1920 × 1080`，在 OBS 里整体等比缩放即可

## 可用命令

```bash
npm run dev    # 启动开发服务器
npm run lint   # 运行 ESLint
npm run build  # 创建生产构建
npm run start  # 启动生产服务器
```

## 项目结构

```text
src/
├── app/
│   ├── api/server-status/route.ts  # Minecraft 状态接口
│   ├── live-overlay/page.tsx       # Overlay 页面
│   ├── globals.css                 # 色板 token、HUD 阴影与动效
│   ├── misans.css                  # MiSans 分片 @font-face
│   └── page.tsx                    # 首页跳转
├── components/live-overlay/
│   ├── StatusPanel.tsx             # 左上角 HUD 面板
│   └── useOverlayData.ts           # 状态轮询、北京时间、公告轮换
└── lib/
    ├── minecraftPing.ts            # Minecraft Java 状态协议
    └── serverStatus.ts             # 浏览器可见的状态类型
public/
├── notices.txt                     # 轮换公告（公开内容）
├── tsl-logo.jpg                    # Logo
└── fonts/misans/                   # MiSans 500 / 700 分片字体
```

## 第三方素材

页面字体为 MiSans（小米 / 蒙纳 / 汉仪），按 `unicode-range` 分片按需加载，仅保留 500 与 700 两个字重，分片取自 TSL 官网。MiSans 依据《MiSans 字体知识产权许可协议》全球免费商用，网页嵌入需注明使用了 MiSans 字体：本页面已在页面中以屏幕阅读器可见文字注明，协议详见 <https://hyperos.mi.com/font/zh/>。

## 隐私说明

- 不要提交 `.env`、`.env.local`、访问令牌、Cookie、直播推流密钥或私人联系方式。
- `public/` 下的文件和 `NEXT_PUBLIC_` 前缀的环境变量会暴露给浏览器。
- 发布前请再次检查 `public/notices.txt`、Logo 和其他素材是否适合公开。
