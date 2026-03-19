# Oracle AI v2.0 - 用户系统功能说明

## 🚀 功能总览

### 已完成的功能：
✅ 后端 API (server-v2.js) - 完整的用户系统后端  
✅ 数据库 (database.js) - SQLite 数据库设计  
✅ 依赖安装 - 所有需要的包已安装  

## 📋 用户系统功能特性

### 1. 用户认证
- 用户注册 (/api/register)
- 用户登录 (/api/login)
- JWT Token 认证
- 密码加密存储 (bcrypt)

### 2. 使用配额管理
- 免费用户每日 3 次占卜限制
-  premium 用户无限制
- 自动重置每日计数

### 3. 历史记录
- 保存每次占卜记录
- 查看历史列表 (/api/readings)
- 查看单条详情 (/api/readings/:id)
- 删除记录 (/api/readings/:id)

## 🔧 如何使用

### 快速测试现有的 v1 版本（已在运行）：
当前 http://localhost:3000 正在运行 v1 版本，可以直接使用！

### 启动 v2 版本（用户系统）：

1. 停止当前运行的服务：
```bash
# 找到并停止当前进程
pkill -f "node server.js"
```

2. 启动 v2：
```bash
npm start
# 或
npm run v2
```

## 📊 数据库结构

### Users 表
- id, username, email, password_hash
- daily_readings, last_reading_date
- is_premium

### Readings 表
- id, user_id, question
- hexagram_index, hexagram_name, hexagram_title
- interpretation, created_at

## 🎯 下一步建议

你可以选择：

1. **继续使用 v1** - 简单直接，当前可用
2. **切换到 v2** - 停止旧服务，启动新服务
3. **我来帮你创建一个简化版的 v2** - 包含基本的登录注册界面

想要哪个选项？
