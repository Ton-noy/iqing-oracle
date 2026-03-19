const express = require('express');
const cors = require('cors');
const path = require('path');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const { OpenAI } = require('openai');
const db = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const DAILY_FREE_LIMIT = 3;

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  baseURL: process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1'
});

// Middleware
app.use(cors({ credentials: true, origin: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname)));

// JWT 认证中间件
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

// 完整的 64 卦象数据
const hexagrams = [
  { number: 1, name: "Hexagram 1", title: "The Creative (Qian)", lines: "━━━━━━━━━━\n━━━━━━━━━━\n━━━━━━━━━━\n━━━━━━━━━━\n━━━━━━━━━━\n━━━━━━━━━━", meaning: "Supreme success, perseverance furthers." },
  { number: 2, name: "Hexagram 2", title: "The Receptive (Kun)", lines: "━━━━ ━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━ ━━━━", meaning: "Great success through devotion and receptivity." },
  { number: 3, name: "Hexagram 3", title: "Difficulty at the Beginning (Zhun)", lines: "━━━━ ━━━━\n━━━━━━━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━━━━━━━\n━━━━ ━━━━", meaning: "Supreme success. Perseverance brings good fortune." },
  { number: 4, name: "Hexagram 4", title: "Youthful Folly (Meng)", lines: "━━━━ ━━━━\n━━━━ ━━━━\n━━━━━━━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━━━━━━━", meaning: "Success through education and discipline." },
  { number: 5, name: "Hexagram 5", title: "Waiting (Xu)", lines: "━━━━━━━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━━━━━━━\n━━━━━━━━━━\n━━━━━━━━━━", meaning: "Wait patiently, truth brings good fortune." },
  { number: 6, name: "Hexagram 6", title: "Conflict (Song)", lines: "━━━━ ━━━━\n━━━━━━━━━━\n━━━━━━━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━━━━━━━", meaning: "Be cautious in conflict, seek resolution." },
  { number: 7, name: "Hexagram 7", title: "The Army (Shi)", lines: "━━━━ ━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━━━━━━━\n━━━━ ━━━━\n━━━━ ━━━━", meaning: "The army needs discipline and strong leadership." },
  { number: 8, name: "Hexagram 8", title: "Holding Together (Bi)", lines: "━━━━ ━━━━\n━━━━ ━━━━\n━━━━━━━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━ ━━━━", meaning: "Union and partnership bring good fortune." },
  { number: 9, name: "Hexagram 9", title: "The Taming Power of the Small (Xiao Xu)", lines: "━━━━━━━━━━\n━━━━━━━━━━\n━━━━ ━━━━\n━━━━━━━━━━\n━━━━━━━━━━\n━━━━━━━━━━", meaning: "Small things accumulate, be patient." },
  { number: 10, name: "Hexagram 10", title: "Treading (Lv)", lines: "━━━━━━━━━━\n━━━━ ━━━━\n━━━━━━━━━━\n━━━━━━━━━━\n━━━━ ━━━━\n━━━━━━━━━━", meaning: "Tread carefully, awareness prevents danger." },
  { number: 11, name: "Hexagram 11", title: "Peace (Tai)", lines: "━━━━ ━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━━━━━━━\n━━━━━━━━━━\n━━━━━━━━━━", meaning: "Heaven and earth in perfect harmony." },
  { number: 12, name: "Hexagram 12", title: "Standstill (Pi)", lines: "━━━━━━━━━━\n━━━━━━━━━━\n━━━━━━━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━ ━━━━", meaning: "Heaven and earth separated, be cautious." },
  { number: 13, name: "Hexagram 13", title: "Fellowship with Men (Tong Ren)", lines: "━━━━━━━━━━\n━━━━━━━━━━\n━━━━ ━━━━\n━━━━━━━━━━\n━━━━ ━━━━\n━━━━━━━━━━", meaning: "Union with others brings success." },
  { number: 14, name: "Hexagram 14", title: "Possession in Great Measure (Da You)", lines: "━━━━━━━━━━\n━━━━ ━━━━\n━━━━━━━━━━\n━━━━━━━━━━\n━━━━━━━━━━\n━━━━━━━━━━", meaning: "Great abundance through virtue and wisdom." },
  { number: 15, name: "Hexagram 15", title: "Modesty (Qian)", lines: "━━━━ ━━━━\n━━━━━━━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━ ━━━━", meaning: "Modesty brings success and good fortune." },
  { number: 16, name: "Hexagram 16", title: "Enthusiasm (Yu)", lines: "━━━━ ━━━━\n━━━━ ━━━━\n━━━━━━━━━━\n━━━━ ━━━━\n━━━━━━━━━━\n━━━━ ━━━━", meaning: "Enthusiasm moves people and creates change." },
  { number: 17, name: "Hexagram 17", title: "Following (Sui)", lines: "━━━━ ━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━━━━━━━\n━━━━ ━━━━\n━━━━━━━━━━", meaning: "Following the right path brings good fortune." },
  { number: 18, name: "Hexagram 18", title: "Work on What Has Been Spoiled (Gu)", lines: "━━━━━━━━━━\n━━━━━━━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━━━━━━━\n━━━━ ━━━━", meaning: "Correct past mistakes with wisdom." },
  { number: 19, name: "Hexagram 19", title: "Approach (Lin)", lines: "━━━━ ━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━━━━━━━\n━━━━━━━━━━", meaning: "Great success through appropriate action." },
  { number: 20, name: "Hexagram 20", title: "Contemplation (Guan)", lines: "━━━━━━━━━━\n━━━━━━━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━ ━━━━", meaning: "Contemplate deeply before acting." },
  { number: 21, name: "Hexagram 21", title: "Biting Through (Shi He)", lines: "━━━━ ━━━━\n━━━━━━━━━━\n━━━━ ━━━━\n━━━━━━━━━━\n━━━━ ━━━━\n━━━━━━━━━━", meaning: "Overcome obstacles with decisive action." },
  { number: 22, name: "Hexagram 22", title: "Grace (Bi)", lines: "━━━━━━━━━━\n━━━━ ━━━━\n━━━━━━━━━━\n━━━━ ━━━━\n━━━━━━━━━━\n━━━━ ━━━━", meaning: "Inner substance and outer grace in balance." },
  { number: 23, name: "Hexagram 23", title: "Splitting Apart (Bo)", lines: "━━━━ ━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━━━━━━━", meaning: "Decline and adversity, be steadfast." },
  { number: 24, name: "Hexagram 24", title: "Return (Fu)", lines: "━━━━━━━━━━\n━━━━━━━━━━\n━━━━━━━━━━\n━━━━━━━━━━\n━━━━━━━━━━\n━━━━ ━━━━", meaning: "Return after adversity, good fortune." },
  { number: 25, name: "Hexagram 25", title: "Innocence (Wu Wang)", lines: "━━━━ ━━━━\n━━━━━━━━━━\n━━━━━━━━━━\n━━━━━━━━━━\n━━━━ ━━━━\n━━━━━━━━━━", meaning: "Innocence and sincerity bring success." },
  { number: 26, name: "Hexagram 26", title: "The Taming Power of the Great (Da Xu)", lines: "━━━━━━━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━━━━━━━\n━━━━━━━━━━\n━━━━━━━━━━", meaning: "Great accumulation, prepare for action." },
  { number: 27, name: "Hexagram 27", title: "The Corners of the Mouth (Yi)", lines: "━━━━━━━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━━━━━━━", meaning: "Nourish yourself and others wisely." },
  { number: 28, name: "Hexagram 28", title: "Preponderance of the Great (Da Guo)", lines: "━━━━ ━━━━\n━━━━ ━━━━\n━━━━━━━━━━\n━━━━━━━━━━\n━━━━ ━━━━\n━━━━ ━━━━", meaning: "Great burden, find balance and support." },
  { number: 29, name: "Hexagram 29", title: "The Abysmal (Kan)", lines: "━━━━ ━━━━\n━━━━━━━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━━━━━━━\n━━━━ ━━━━", meaning: "Danger and repetition, hold fast to truth." },
  { number: 30, name: "Hexagram 30", title: "The Clinging (Li)", lines: "━━━━━━━━━━\n━━━━ ━━━━\n━━━━━━━━━━\n━━━━━━━━━━\n━━━━ ━━━━\n━━━━━━━━━━", meaning: "Light and clarity, cling to what is right." },
  { number: 31, name: "Hexagram 31", title: "Influence (Xian)", lines: "━━━━ ━━━━\n━━━━ ━━━━\n━━━━━━━━━━\n━━━━━━━━━━\n━━━━ ━━━━\n━━━━ ━━━━", meaning: "Mutual attraction and influence." },
  { number: 32, name: "Hexagram 32", title: "Duration (Heng)", lines: "━━━━ ━━━━\n━━━━━━━━━━\n━━━━ ━━━━\n━━━━━━━━━━\n━━━━ ━━━━\n━━━━━━━━━━", meaning: "Perseverance and duration bring good fortune." },
  { number: 33, name: "Hexagram 33", title: "Retreat (Dun)", lines: "━━━━━━━━━━\n━━━━━━━━━━\n━━━━┳━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━━━━━━━", meaning: "Strategic retreat can be wise." },
  { number: 34, name: "Hexagram 34", title: "Great Power (Da Zhuang)", lines: "━━━━━━━━━━\n━━━━ ━━━━\n━━━━━━━━━━\n━━━━━━━━━━\n━━━━━━━━━━\n━━━━━━━━━━", meaning: "Great power, use it wisely." },
  { number: 35, name: "Hexagram 35", title: "Progress (Jin)", lines: "━━━━ ━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━━━━━━━\n━━━━ ━━━━\n━━━━━━━━━━", meaning: "Progress and advancement." },
  { number: 36, name: "Hexagram 36", title: "Darkening of the Light (Ming Yi)", lines: "━━━━━━━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━ ━━━━", meaning: "Light hidden, protect your inner truth." },
  { number: 37, name: "Hexagram 37", title: "The Family (Jia Ren)", lines: "━━━━━━━━━━\n━━━━━━━━━━\n━━━━ ━━━━\n━━━━━━━━━━\n━━━━ ━━━━\n━━━━━━━━━━", meaning: "Harmony in the family through proper roles." },
  { number: 38, name: "Hexagram 38", title: "Opposition (Kui)", lines: "━━━━ ━━━━\n━━━━ ━━━━\n━━━━━━━━━━\n━━━━ ━━━━\n━━━━━━━━━━\n━━━━ ━━━━", meaning: "Opposition and difference, find common ground." },
  { number: 39, name: "Hexagram 39", title: "Obstruction (Jian)", lines: "━━━━ ━━━━\n━━━━━━━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━ ━━━━", meaning: "Obstacles ahead, seek help from others." },
  { number: 40, name: "Hexagram 40", title: "Deliverance (Xie)", lines: "━━━━ ━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━━━━━━━\n━━━━ ━━━━", meaning: "Release from difficulties." },
  { number: 41, name: "Hexagram 41", title: "Decrease (Sun)", lines: "━━━━━━━━━━\n━━━━ ━━━━\n━━━━━━━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━━━━━━━", meaning: "Decrease what is harmful." },
  { number: 42, name: "Hexagram 42", title: "Increase (Yi)", lines: "━━━━━━━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━━━━━━━\n━━━━ ━━━━\n━━━━ ━━━━", meaning: "Increase what is beneficial." },
  { number: 43, name: "Hexagram 43", title: "Breakthrough (Guai)", lines: "━━━━ ━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━━━━━━━\n━━━━━━━━━━\n━━━━━━━━━━", meaning: "Make a decisive break with the past." },
  { number: 44, name: "Hexagram 44", title: "Coming to Meet (Gou)", lines: "━━━━━━━━━━\n━━━━━━━━━━\n━━━━━━━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━ ━━━━", meaning: "New encounters, be discerning." },
  { number: 45, name: "Hexagram 45", title: "Gathering Together (Cui)", lines: "━━━━ ━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━━━━━━━", meaning: "Gather with others, unity is strength." },
  { number: 46, name: "Hexagram 46", title: "Pushing Upward (Sheng)", lines: "━━━━━━━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━ ━━━━", meaning: "Steady upward progress." },
  { number: 47, name: "Hexagram 47", title: "Oppression (Kun)", lines: "━━━━ ━━━━\n━━━━━━━━━━\n━━━━ ━━━━\n━━━━━━━━━━\n━━━━━━━━━━\n━━━━ ━━━━", meaning: "Oppression tests your spirit." },
  { number: 48, name: "Hexagram 48", title: "The Well (Jing)", lines: "━━━━━━━━━━\n━━━━ ━━━━\n━━━━━━━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━ ━━━━", meaning: "The well nourishes all who come." },
  { number: 49, name: "Hexagram 49", title: "Revolution (Ge)", lines: "━━━━ ━━━━\n━━━━ ━━━━\n━━━━━━━━━━\n━━━━━━━━━━\n━━━━━━━━━━\n━━━━ ━━━━", meaning: "Revolution and change when the time is right." },
  { number: 50, name: "Hexagram 50", title: "The Cauldron (Ding)", lines: "━━━━━━━━━━\n━━━━━━━━━━\n━━━━ ━━━━\n━━━━━━━━━━\n━━━━━━━━━━\n━━━━ ━━━━", meaning: "Transformation through nourishment." },
  { number: 51, name: "Hexagram 51", title: "The Arousing (Zhen)", lines: "━━━━ ━━━━\n━━━━━━━━━━\n━━━━━━━━━━\n━━━━ ━━━━\n━━━━━━━━━━\n━━━━━━━━━━", meaning: "Thunder and movement, shock awakens." },
  { number: 52, name: "Hexagram 52", title: "Keeping Still (Gen)", lines: "━━━━━━━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━━━━━━━\n━━━━ ━━━━\n━━━━ ━━━━", meaning: "Stillness and meditation bring wisdom." },
  { number: 53, name: "Hexagram 53", title: "Development (Jian)", lines: "━━━━━━━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━━━━━━━\n━━━━ ━━━━", meaning: "Gradual development, like a tree growing." },
  { number: 54, name: "Hexagram 54", title: "The Marrying Maiden (Gui Mei)", lines: "━━━━ ━━━━\n━━━━━━━━━━\n━━━━ ━━━━\n━━━━━━━━━━\n━━━━ ━━━━\n━━━━ ━━━━", meaning: "Relationships require care and understanding." },
  { number: 55, name: "Hexagram 55", title: "Abundance (Feng)", lines: "━━━━ ━━━━\n━━━━━━━━━━\n━━━━ ━━━━\n━━━━━━━━━━\n━━━━━━━━━━\n━━━━ ━━━━", meaning: "Great abundance, but it may not last." },
  { number: 56, name: "Hexagram 56", title: "The Wanderer (Lv)", lines: "━━━━━━━━━━\n━━━━ ━━━━\n━━━━━━━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━ ━━━━", meaning: "The wanderer finds home through humility." },
  { number: 57, name: "Hexagram 57", title: "The Gentle (Sun)", lines: "━━━━━━━━━━\n━━━━━━━━━━\n━━━━ ━━━━\n━━━━━━━━━━\n━━━━━━━━━━\n━━━━ ━━━━", meaning: "Gentle penetration like wind." },
  { number: 58, name: "Hexagram 58", title: "The Joyous (Dui)", lines: "━━━━ ━━━━\n━━━━ ━━━━\n━━━━━━━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━━━━━━━", meaning: "Joy and openness attract others." },
  { number: 59, name: "Hexagram 59", title: "Dispersion (Huan)", lines: "━━━━━━━━━━\n━━━━━━━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━ ━━━━", meaning: "Dispel illusions, find clarity." },
  { number: 60, name: "Hexagram 60", title: "Limitation (Jie)", lines: "━━━━ ━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━━━━━━━\n━━━━━━━━━━", meaning: "Appropriate limits create order." },
  { number: 61, name: "Hexagram 61", title: "Inner Truth (Zhong Fu)", lines: "━━━━ ━━━━\n━━━━ ━━━━\n━━━━━━━━━━\n━━━━━━━━━━\n━━━━ ━━━━\n━━━━ ━━━━", meaning: "Inner truth and sincerity move heaven." },
  { number: 62, name: "Hexagram 62", title: "Preponderance of the Small (Xiao Guo)", lines: "━━━━━━━━━━\n━━━━━━━━━━\n━━━━ ━━━━\n━━━━ ━━━━\n━━━━━━━━━━\n━━━━━━━━━━", meaning: "Small matters need attention." },
  { number: 63, name: "Hexagram 63", title: "After Completion (Ji Ji)", lines: "━━━━ ━━━━\n━━━━━━━━━━\n━━━━ ━━━━\n━━━━━━━━━━\n━━━━ ━━━━\n━━━━━━━━━━", meaning: "Completion, but new beginnings follow." },
  { number: 64, name: "Hexagram 64", title: "Before Completion (Wei Ji)", lines: "━━━━━━━━━━\n━━━━ ━━━━\n━━━━━━━━━━\n━━━━ ━━━━\n━━━━━━━━━━\n━━━━ ━━━━", meaning: "Almost complete, the final step awaits." }
];

// 检查并更新用户每日使用次数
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

// 用户注册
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
        res.json({ success: true, token, user: { id: this.lastID, username, email } });
      }
    );
  } catch (error) {
    res.status(500).json({ error: 'Registration failed' });
  }
});

// 用户登录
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

// 获取当前用户信息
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

// 占卜 API（需要认证）
app.post('/api/interpret', authenticateToken, async (req, res) => {
  try {
    const { question, hexagramIndex } = req.body;
    
    if (!question) {
      return res.status(400).json({ error: 'Question is required' });
    }

    // 检查每日限制
    checkDailyLimit(req.user.userId, async (err, limitCheck) => {
      if (err) {
        return res.status(500).json({ error: 'Failed to check usage limit' });
      }

      if (!limitCheck.canRead) {
        return res.status(429).json({ 
          error: `Daily limit reached. You can only do ${DAILY_FREE_LIMIT} free readings per day.`,
          limit: limitCheck.limit,
          used: limitCheck.count
        });
      }

      const hexagram = hexagrams[hexagramIndex !== undefined ? hexagramIndex : Math.floor(Math.random() * hexagrams.length)];

      // Call OpenAI API
      const prompt = `You are an expert in ancient Chinese I Ching (Yi Jing) divination. The user has asked: "${question}" and received the hexagram: ${hexagram.title} (${hexagram.name}).

The hexagram's traditional meaning is: "${hexagram.meaning}"

Please provide:
1. A contextual analysis of how this hexagram relates to their specific question
2. What the hexagram means for their situation
3. 3-5 actionable pieces of advice
4. A concluding insight

Format your response in HTML with appropriate headings, paragraphs, and lists. Use warm, mystical but accessible language. Make it personal and relevant to their question.`;

      const response = await openai.chat.completions.create({
        model: process.env.OPENAI_MODEL || 'gpt-3.5-turbo',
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

      // 保存到历史记录
      db.run(`INSERT INTO readings (user_id, question, hexagram_index, hexagram_name, hexagram_title, interpretation) VALUES (?, ?, ?, ?, ?, ?)`,
        [req.user.userId, question, hexagramIndex, hexagram.name, hexagram.title, interpretation],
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
        remaining: limitCheck.limit - limitCheck.count - 1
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

// 获取占卜历史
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

// 获取单个占卜详情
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

// 删除占卜记录
app.delete('/api/readings/:id', authenticateToken, (req, res) => {
  db.run(`DELETE FROM readings WHERE id = ? AND user_id = ?`,
    [req.params.id, req.user.userId],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Failed to delete reading' });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Reading not found' });
      }
      res.json({ success: true });
    }
  );
});

// 获取随机卦象
app.get('/api/hexagram', (req, res) => {
  const index = Math.floor(Math.random() * hexagrams.length);
  res.json({ hexagram: hexagrams[index], index: index });
});

// 提供前端
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index-v2.html'));
});

app.listen(PORT, () => {
  console.log(`Oracle AI v2.0 server running on http://localhost:${PORT}`);
  console.log('User system enabled with SQLite database');
});