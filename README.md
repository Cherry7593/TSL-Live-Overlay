# TSL Live Overlay

一个面向 Minecraft 直播的 OBS 浏览器叠加层，基于 Next.js、React、TypeScript 和 Tailwind CSS 构建。

页面针对 `1920 × 1080` 直播画面设计，使用透明背景，可显示 Minecraft 服务器在线状态、北京时间和轮换公告。

## 功能

- Minecraft Java 版服务器状态和在线人数查询
- 北京时间实时显示
- 从 `public/notices.txt` 读取并轮换公开公告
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

   地址可包含端口，例如 `mc.example.com:25565`。`.env.local` 已被 Git 忽略，不会上传到仓库。

4. 按需编辑 `public/notices.txt`。该文件会被浏览器直接读取，因此只应填写适合公开展示的内容。

5. 启动开发服务器：

   ```bash
   npm run dev
   ```

6. 打开 [http://localhost:3000/live-overlay](http://localhost:3000/live-overlay)。

## OBS 设置

在 OBS 中添加“浏览器”来源：

- URL：`http://localhost:3000/live-overlay`
- 宽度：`1920`
- 高度：`1080`
- 建议勾选“场景变为活动状态时刷新浏览器”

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
│   └── page.tsx                    # 首页跳转
├── components/live-overlay/        # Overlay 组件
└── lib/
    ├── minecraftPing.ts            # Minecraft Java 状态协议
    └── mockOverlayData.ts          # 首屏占位状态
public/
├── notices.txt                     # 轮换公告（公开内容）
├── tsl-logo.jpg                    # Logo
└── maoken-tangyuan.ttf             # 页面字体
```

## 第三方素材

`public/maoken-tangyuan.ttf` 为猫啃网糖圆体，字体本身依据 SIL Open Font License 1.1 发布。授权与版权声明见 [FONT_LICENSE.txt](FONT_LICENSE.txt)。

## 隐私说明

- 不要提交 `.env`、`.env.local`、访问令牌、Cookie、直播推流密钥或私人联系方式。
- `public/` 下的文件和 `NEXT_PUBLIC_` 前缀的环境变量会暴露给浏览器。
- 发布前请再次检查 `public/notices.txt`、Logo 和其他素材是否适合公开。
