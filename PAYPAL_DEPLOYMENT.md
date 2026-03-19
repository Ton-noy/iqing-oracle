# PayPal 支付系统 - 完整部署指南

## ✅ 已完成的工作

### 1. 后端集成 (`server-paypal-complete.js`)
- ✅ PayPal SDK 完整集成
- ✅ 创建订单 API (`/api/paypal/create-order`)
- ✅ 捕获订单 API (`/api/paypal/capture-order`)
- ✅ 沙盒/生产环境自动切换
- ✅ 支付成功后自动升级用户权限

### 2. 前端集成 (`index-paypal.html`)
- ✅ PayPal SDK 动态加载
- ✅ PayPal 支付按钮组件
- ✅ 支付流程模态框
- ✅ 支付状态实时更新

### 3. 配置文件
- ✅ `.env` - PayPal 凭证已配置（沙盒模式）
- ✅ `package.json` - 启动脚本已更新
- ✅ `test-paypal.js` - 配置测试工具

## 🚀 快速启动

### 测试 PayPal 配置
```bash
cd oracle-ai
node test-paypal.js
```

### 启动服务
```bash
cd oracle-ai
npm start
```

服务将在 `http://localhost:3000` 启动

## 📋 API 端点说明

### PayPal 相关
| 端点 | 方法 | 说明 |
|------|------|------|
| `/api/paypal/create-order` | POST | 创建 PayPal 订单 |
| `/api/paypal/capture-order` | POST | 捕获 PayPal 支付 |

### 现有功能
| 端点 | 方法 | 说明 |
|------|------|------|
| `/api/register` | POST | 用户注册 |
| `/api/login` | POST | 用户登录 |
| `/api/interpret` | POST | AI 占卜解读 |
| `/api/pricing` | GET | 获取定价信息 |
| `/api/upgrade` | POST | 模拟升级（备用） |

## 🔧 环境变量配置

当前 `.env` 已配置：
```env
# PayPal Configuration
PAYPAL_CLIENT_ID=AcxB4CWdX2F0OjYURAhJ8SyI7PBvG0k7PbXv608hAMyYrlJEzJ9XEvkVKuLmBiN88yTcN3y-K2jG0UbC
PAYPAL_CLIENT_SECRET=EM5TjI3PXPqZ12FgysEunTU0V9yk8i8FSqKT1Gq1ogDg4L44ulxWyc4j7OHhm32ICLttLbmeTxql0FJd
PAYPAL_MODE=sandbox
```

### 生产环境切换
修改 `PAYPAL_MODE` 为 `live` 并更新凭证：
```env
PAYPAL_MODE=live
PAYPAL_CLIENT_ID=your-live-client-id
PAYPAL_CLIENT_SECRET=your-live-client-secret
```

## 🧪 测试流程

### 沙盒测试步骤
1. 启动服务：`npm start`
2. 访问：`http://localhost:3000`
3. 注册/登录账号
4. 点击"Upgrade Now"按钮
5. 使用 PayPal 沙盒账号测试支付
   - 沙盒买家账号：`sb-xxx@personal.example.com`
   - 沙盒密码：系统生成的密码

### PayPal 沙盒账号管理
访问 https://developer.paypal.com/dashboard/ 管理沙盒账号

## 📊 项目文件结构

```
oracle-ai/
├── server-paypal-complete.js  ✨ 新的主服务器（PayPal集成）
├── server-final.js             📦 旧版本服务器（备用）
├── index-paypal.html           ✨ 新的前端页面（PayPal按钮）
├── index-final.html            📦 旧版本前端（备用）
├── test-paypal.js              🧪 PayPal配置测试工具
├── PAYPAL_DEPLOYMENT.md        📖 本文档
├── package.json                📦 已更新启动脚本
└── .env                        🔐 PayPal凭证已配置
```

## 🎯 下一步

1. **测试沙盒支付** - 使用 PayPal 沙盒账号完成完整支付流程
2. **验证用户升级** - 确认支付后 `is_premium` 字段正确更新
3. **前端测试** - 测试各种设备上的 PayPal 按钮显示
4. **生产部署准备** - 准备 live 模式的 PayPal 凭证

## ⚠️ 注意事项

- 🔒 永远不要将 `.env` 文件提交到 Git
- 🧪 先在沙盒环境充分测试再切换到生产
- 💰 生产环境切换前确认 PayPal 账户已验证
- 📱 确保移动端响应式设计正常

## 🆘 故障排除

### PayPal 按钮不显示
- 检查浏览器控制台是否有错误
- 验证 `PAYPAL_CLIENT_ID` 是否正确
- 确认网络可以访问 `paypal.com`

### 支付失败
- 查看服务器日志获取详细错误
- 确认 PayPal 账户状态正常
- 验证沙盒账号余额充足

---

**Status**: ✅ PayPal系统完整集成完成！  
**Ready to deploy**: Yes (sandbox mode)
