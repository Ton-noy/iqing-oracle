# PayPal 支付系统接入指南

## 📋 定价方案

| 方案 | 价格 | 功能 |
|------|------|------|
| **Free** | $0 | 3 readings/day |
| **Pro** | **$4.99/month** | Unlimited readings + full history |

## 🔧  PayPal 配置步骤

### 1. 获取 PayPal API 凭证

1. 访问 https://developer.paypal.com/
2. 登录或注册 PayPal 开发者账号
3. 进入 "Dashboard" → "My Apps & Credentials"
4. 创建 App（选择 "Merchant"）
5. 获取以下凭证：
   - `CLIENT_ID`
   - `CLIENT_SECRET`

### 2. 配置 .env 文件

在 `.env` 文件中添加：

```env
# PayPal Configuration
PAYPAL_CLIENT_ID=your-paypal-client-id
PAYPAL_CLIENT_SECRET=your-paypal-client-secret
PAYPAL_MODE=sandbox  # 测试时用 sandbox，正式上线改为 live

# Pricing
PRO_PRICE=4.99
PRO_CURRENCY=USD
```

### 3. PayPal 订阅产品设置

在 PayPal 中创建订阅产品：
- **产品名称：** I Ching Oracle Pro
- **价格：** $4.99/月
- **计费周期：** 每月

## 🚀 API 端点

### 创建订阅
- `POST /api/subscribe` - 创建 PayPal 订阅
- `GET /api/subscribe/success` - 支付成功回调
- `GET /api/subscribe/cancel` - 支付取消回调

### 订阅管理
- `GET /api/subscription` - 获取当前订阅状态
- `POST /api/subscription/cancel` - 取消订阅

## 💡 测试模式

使用 PayPal Sandbox 测试：
- 沙盒账号：sb-xxxxxx@personal.example.com
- 沙盒密码：系统生成的密码
