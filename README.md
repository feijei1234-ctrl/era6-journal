# ERA6 Journal 📔

一个基于 AI 的智能日记应用，使用 Google Gemini API 提供语音输入和智能分析功能。

## ✨ 功能特点

- 🎤 语音输入记录日记
- 🤖 AI 智能分析和总结
- 📊 数据可视化展示
- 📅 日视图和周视图
- 🌐 多语言支持

## 🚀 本地运行

**前置要求：** Node.js 18+

1. 克隆仓库：
   ```bash
   git clone https://github.com/你的用户名/era6-journal.git
   cd era6-journal
   ```

2. 安装依赖：
   ```bash
   npm install
   ```

3. 配置环境变量：
   - 复制 `.env.local` 文件
   - 将 `GEMINI_API_KEY` 设置为你的 [Google Gemini API Key](https://aistudio.google.com/app/apikey)

4. 运行应用：
   ```bash
   npm run dev
   ```

5. 打开浏览器访问 `http://localhost:5173`

## 🌐 部署到 GitHub Pages

1. 修改 `vite.config.ts`，添加 base 路径（如果仓库名不是用户名.github.io）
2. 运行 `npm run build` 生成静态文件
3. 将 `dist` 文件夹部署到 GitHub Pages

## 📝 技术栈

- React 19
- TypeScript
- Vite
- Google Gemini API
- Recharts (数据可视化)
- Lucide React (图标)

## 📄 License

MIT
