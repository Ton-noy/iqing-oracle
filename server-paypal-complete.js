const express = require('express');
const cors = require('cors');
const path = require('path');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const { OpenAI } = require('openai');
const db = require('./database');

// PayPal SDK
const paypal = require('@paypal/checkout-server-sdk');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'oracle-ai-secret-key-change-in-production-2025';
const DAILY_FREE_LIMIT = 3;
const PRO_PRICE = parseFloat(process.env.PRO_PRICE) || 4.99;
const PRO_CURRENCY = process.env.PRO_CURRENCY || 'USD';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  baseUrl: process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1'
});

// PayPal 环境配置
function getPayPalEnvironment() {
  const clientId = process.env.PAYPAL_CLIENT_ID;
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET;
  
  if (process.env.PAYPAL_MODE === 'live') {
    return new paypal.core.LiveEnvironment(clientId, clientSecret);
  }
  return new paypal.core.SandboxEnvironment(clientId, clientSecret);
}

// PayPal 客户端初始化
let paypalClient = null;
if (process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET) {
  const environment = getPayPalEnvironment();
  paypalClient = new paypal.core.PayPalHttpClient(environment);
  console.log('✅ PayPal client initialized in', process.env.PAYPAL_MODE || 'sandbox', 'mode');
}

app.use(cors({ credentials: true, origin: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname)));

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid token' });
    }
    req.user = user;
    next();
  });
};

const hexagrams = [
  { number: 1, name: "Hexagram 1", title: "The Creative (Qian)", lines: "━━━━━━━━━━\n━━━━━━━━━━\n━━━━━━━━━━\n━━━━━━━━━━\n━━━━━━━━━━\n━━━━━━━━━━", meaning: "Supreme success, perseverance furthers." },
  { number: 2, name: "Hexagram 2", title: "The Receptive (Kun)", lines: "━━━━ ━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━ ━━━━", meaning: "Great success through devotion and receptivity." },
  { number: 3, name: "Hexagram 3", title: "Difficulty at the Beginning (Zhun)", lines: "━━━━ ━━━━\n━━━━━━━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━━━━━━━\n━━━━ ━━━━", meaning: "Supreme success. Perseverance brings good fortune." },
  { number: 4, name: "Hexagram 4", title: "Youthful Folly (Meng)", lines: "━━━━ ━━━━\n━━━━ ━━━━\n━━━━━━━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━━━━━━━", meaning: "Success through education and discipline." },
  { number: 5, name: "Hexagram 5", title: "Waiting (Xu)", lines: "━━━━━━━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━━━━━━━\n━━━━━━━━━━\n━━━━━━━━━━", meaning: "Wait patiently, truth brings good fortune." },
  { number: 6, name: "Hexagram 6", title: "Conflict (Song)", lines: "━━━━ ━━━━\n━━━━━━━━━━\n━━━━━━━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━━━━━━━", meaning: "Be cautious in conflict, seek resolution." },
  { number: 7, name: "Hexagram 7", title: "The Army (Shi)", lines: "━━━━ ━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━━━━━━━\n━━━━ ━━━━\n━━━━ ━━━━", meaning: "The army needs discipline and strong leadership." },
  { number: 8, name: "Hexagram 8", title: "Holding Together (Bi)", lines: "━━━━ ━━━━\n━━━━ ━━━━\n━━━━━━━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━ ━━━━", meaning: "Union and partnership bring good fortune." }
];

function checkDailyLimit(userId, callback) {
  const today = new Date().toISOString().split('T')[0];
  
  db.get('SELECT daily_readings, last_reading_date, is_premium FROM users WHERE id = ?', [userId], (err, user) => {
    if (err) return callback(err);
    if (!user) return callback(new Error('User not found'));
    
    if (user.is_premium) {
      return callback(null, { canRead: true, count: 0, limit: Infinity });
    }
    
    let newCount = user.daily_readings;
    if (user.last_reading_date !== today) {
      newCount = 0;
    }
    
    if (newCount >= DAILY_FREE_LIMIT) {
      return callback(null, { canRead: false, count: newCount, limit: DAILY_FREE_LIMIT });
    }
    
    callback(null, { canRead: true, count: newCount, limit: DAILY_FREE_LIMIT });
  });
}

function incrementDailyReading(userId) {
  const today = new Date().toISOString().split('T')[0];
  db.run('UPDATE users SET daily_readings = daily_readings + 1, last_reading_date = ? WHERE id = ?', [today, userId]);
}

app.post('/api/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;
    
    if (!username || !email || !password) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    db.run('INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)', 
      [username, email, passwordHash], 
      function(err) {
        if (err) {
          if (err.message.includes('UNIQUE')) {
            return res.status(400).json({ error: 'Username or email already exists' });
          }
          return res.status(500).json({ error: 'Registration failed' });
        }

        const token = jwt.sign({ userId: this.lastID, username }, JWT_SECRET, { expiresIn: '7d' });
        res.json({ success: true, token, user: { id: this.lastID, username, email, is_premium: false } });
      }
    );
  } catch (error) {
    res.status(500).json({ error: 'Registration failed' });
  }
});

app.post('/api/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    db.get('SELECT * FROM users WHERE username = ?', [username], async (err, user) => {
      if (err || !user) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const validPassword = await bcrypt.compare(password, user.password_hash);
      if (!validPassword) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const token = jwt.sign({ userId: user.id, username: user.username }, JWT_SECRET, { expiresIn: '7d' });
      res.json({ 
        success: true, 
        token, 
        user: { 
          id: user.id, 
          username: user.username, 
          email: user.email,
          is_premium: user.is_premium 
        } 
      });
    });
  } catch (error) {
    res.status(500).json({ error: 'Login failed' });
  }
});

app.get('/api/user', authenticateToken, (req, res) => {
  db.get('SELECT id, username, email, is_premium, daily_readings, last_reading_date FROM users WHERE id = ?', 
    [req.user.userId], 
    (err, user) => {
      if (err || !user) {
        return res.status(404).json({ error: 'User not found' });
      }
      res.json({ user });
    }
  );
});

app.post('/api/interpret', authenticateToken, async (req, res) => {
  try {
    const { question, hexagramIndex } = req.body;
    
    if (!question) {
      return res.status(400).json({ error: 'Question is required' });
    }

    checkDailyLimit(req.user.userId, async (err, limitCheck) => {
      if (err) {
        return res.status(500).json({ error: 'Failed to check usage limit' });
      }

      if (!limitCheck.canRead) {
        return res.status(429).json({ 
          error: `Daily limit reached. Upgrade to Pro for unlimited readings!`,
          limit: limitCheck.limit,
          used: limitCheck.count
        });
      }

      const hexagram = hexagrams[hexagramIndex !== undefined ? hexagramIndex : Math.floor(Math.random() * hexagrams.length)];

      const prompt = `You are an expert in ancient Chinese I Ching (Yi Jing) divination. The user has asked: "${question}" and received the hexagram: ${hexagram.title} (${hexagram.name}).

The hexagram's traditional meaning is: "${hexagram.meaning}"

Please provide:
1. A contextual analysis of how this hexagram relates to their specific question
2. What the hexagram means for their situation
3. 3-5 actionable pieces of advice
4. A concluding insight

Format your response in HTML with appropriate headings, paragraphs, and lists. Use warm, mystical but accessible language. Make it personal and relevant to their question.`;

      const response = await openai.chat.completions.create({
        model: process.env.OPENAI_MODEL || 'deepseek-chat',
        messages: [
          {
            role: 'system',
            content: 'You are a wise oracle interpreting the I Ching. You speak with ancient wisdom but in modern, accessible language.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.8,
        max_tokens: 1000
      });

      const interpretation = response.choices[0].message.content;

      db.run(`INSERT INTO readings (user_id, question, hexagram_index, hexagram_name, hexagram_title, interpretation) VALUES (?, ?, ?, ?, ?, ?)`,
        [req.user.userId, question, hexagramIndex || 0, hexagram.name, hexagram.title, interpretation],
        function(err) {
          if (err) {
            console.error('Failed to save reading:', err);
          } else {
            incrementDailyReading(req.user.userId);
          }
        }
      );

      res.json({
        success: true,
        hexagram: hexagram,
        interpretation: interpretation,
        remaining: limitCheck.limit === Infinity ? 'Unlimited' : (limitCheck.limit - limitCheck.count - 1)
      });
    });

  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to generate interpretation',
      details: error.message
    });
  }
});

app.get('/api/readings', authenticateToken, (req, res) => {
  const limit = req.query.limit || 20;
  const offset = req.query.offset || 0;

  db.all(`SELECT * FROM readings WHERE user_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?`,
    [req.user.userId, limit, offset],
    (err, readings) => {
      if (err) {
        return res.status(500).json({ error: 'Failed to fetch readings' });
      }
      res.json({ readings });
    }
  );
});

app.get('/api/readings/:id', authenticateToken, (req, res) => {
  db.get(`SELECT * FROM readings WHERE id = ? AND user_id = ?`,
    [req.params.id, req.user.userId],
    (err, reading) => {
      if (err) {
        return res.status(500).json({ error: 'Failed to fetch reading' });
      }
      if (!reading) {
        return res.status(404).json({ error: 'Reading not found' });
      }
      res.json({ reading });
    }
  );
});

app.get('/api/hexagram', (req, res) => {
  const index = Math.floor(Math.random() * hexagrams.length);
  res.json({ hexagram: hexagrams[index], index: index });
});

app.get('/api/pricing', (req, res) => {
  res.json({
    plans: [
      {
        id: 'free',
        name: 'Free',
        price: 0,
        currency: PRO_CURRENCY,
        period: null,
        features: [
          '3 readings per day',
          'Basic AI interpretation',
          'History saving (last 10)'
        ]
      },
      {
        id: 'pro',
        name: 'Pro',
        price: PRO_PRICE,
        currency: PRO_CURRENCY,
        period: 'month',
        features: [
          'Unlimited readings',
          'Full history access',
          'Priority support',
          'Detailed AI reports'
        ],
        popular: true
      }
    ],
    paypal: {
      clientId: process.env.PAYPAL_CLIENT_ID,
      mode: process.env.PAYPAL_MODE || 'sandbox'
    }
  });
});

// PayPal 创建订单
app.post('/api/paypal/create-order', authenticateToken, async (req, res) => {
  try {
    if (!paypalClient) {
      return res.status(500).json({ error: 'PayPal not configured' });
    }

    const request = new paypal.orders.OrdersCreateRequest();
    request.prefer('return=representation');
    request.requestBody({
      intent: 'CAPTURE',
      purchase_units: [
        {
          description: 'I Ching Oracle Pro Subscription - Monthly',
          amount: {
            currency_code: PRO_CURRENCY,
            value: PRO_PRICE.toFixed(2)
          }
        }
      ],
      application_context: {
        brand_name: 'I Ching Oracle',
        locale: 'en-US',
        landing_page: 'BILLING',
        user_action: 'PAY_NOW',
        return_url: 'https://example.com/success',
        cancel_url: 'https://example.com/cancel'
      }
    });

    const order = await paypalClient.execute(request);
    res.json({
      success: true,
      orderId: order.result.id,
      status: order.result.status
    });
  } catch (error) {
    console.error('PayPal create order error:', error);
    res.status(500).json({ 
      error: 'Failed to create PayPal order',
      details: error.message
    });
  }
});

// PayPal 捕获订单
app.post('/api/paypal/capture-order', authenticateToken, async (req, res) => {
  try {
    const { orderId } = req.body;
    
    if (!orderId) {
      return res.status(400).json({ error: 'Order ID is required' });
    }

    if (!paypalClient) {
      return res.status(500).json({ error: 'PayPal not configured' });
    }

    const request = new paypal.orders.OrdersCaptureRequest(orderId);
    request.requestBody({});

    const capture = await paypalClient.execute(request);
    
    if (capture.result.status === 'COMPLETED') {
      db.run('UPDATE users SET is_premium = 1 WHERE id = ?', [req.user.userId], function(err) {
        if (err) {
          return res.status(500).json({ error: 'Failed to upgrade user' });
        }
        res.json({ 
          success: true, 
          message: 'Upgraded to Pro successfully!',
          captureId: capture.result.purchase_units[0].payments.captures[0].id
        });
      });
    } else {
      res.status(400).json({ 
        error: 'Payment not completed',
        status: capture.result.status
      });
    }
  } catch (error) {
    console.error('PayPal capture error:', error);
    res.status(500).json({ 
      error: 'Failed to capture payment',
      details: error.message
    });
  }
});

// 模拟升级（备用方案）
app.post('/api/upgrade', authenticateToken, (req, res) => {
  db.run('UPDATE users SET is_premium = 1 WHERE id = ?', [req.user.userId], function(err) {
    if (err) {
      return res.status(500).json({ error: 'Failed to upgrade' });
    }
    res.json({ success: true, message: 'Upgraded to Pro successfully!' });
  });
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index-paypal.html'));
});

app.listen(PORT, () => {
  console.log(`🚀 I Ching Oracle server running on http://localhost:${PORT}`);
  console.log('📦 User system enabled with SQLite database');
  console.log(`💰 Pricing: Free (3/day) | Pro ($${PRO_PRICE}/month)`);
  if (paypalClient) {
    console.log('✅ PayPal integration complete - ready to process payments');
  } else {
    console.log('⚠️ PayPal not configured - check .env file');
  }
});
