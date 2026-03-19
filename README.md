# Oracle AI - 真实 OpenAI API 接入版

## 项目介绍
这是一个结合了中国古代易经（I Ching）占卜和现代 AI 解读的项目。

## 安装和配置

### 1. 安装依赖
```bash
cd oracle-ai
npm install
```

### 2. 配置环境变量

复制 `.env.example` 为 `.env`：
```bash
cp .env.example .env
```

然后编辑 `.env` 文件，填入你的 OpenAI API 密钥：

```env
# OpenAI API Configuration
OPENAI_API_KEY=sk-your-actual-api-key-here
OPENAI_BASE_URL=https://api.openai.com/v1
OPENAI_MODEL=gpt-3.5-turbo

# Server Configuration
PORT=3000
```

如果你使用的是其他兼容 OpenAI API 的服务（如 Azure OpenAI 或其他第三方 API），请修改 `OPENAI_BASE_URL`。

### 3. 启动服务
```bash
npm start
```

服务将在 `http://localhost:3000` 启动。

## 使用说明
1. 在浏览器中打开 `http://localhost:3000`
2. 输入你想问的问题
3. 点击 "Cast the Coins"
4. 等待系统生成卦象和 AI 解读

## 项目结构
```
oracle-ai/
├── server.js          # 后端服务器
├── index.html         # 前端页面
├── package.json       # 项目依赖
├── .env.example       # 环境变量模板
├── .env               # 你的实际环境变量（需要自己创建）
└── README.md          # 说明文档
```

## 主要改进
相比演示版，这个版本：
- ✅ 接入了真实的 OpenAI API
- ✅ 包含完整的 64 卦象数据
- ✅ AI 解读会结合你的具体问题
- ✅ 返回真实的、有深度的解读内容
