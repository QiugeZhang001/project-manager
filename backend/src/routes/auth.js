const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { query } = require('../config/database');
const { authenticate } = require('../middleware/auth');

// 注册
router.post('/register', async (req, res, next) => {
  try {
    const { username, email, password, displayName } = req.body;
    if (!username || !email || !password || !displayName) {
      return res.status(400).json({ error: '请填写所有必填字段' });
    }

    const existing = await query(
      'SELECT id FROM users WHERE username = $1 OR email = $2',
      [username, email]
    );
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: '用户名或邮箱已存在' });
    }

    const hash = await bcrypt.hash(password, 10);
    const id = crypto.randomUUID();
    const result = await query(
      `INSERT INTO users (id, username, email, password_hash, display_name)
       VALUES ($1, $2, $3, $4, $5) RETURNING id, username, email, display_name, role, created_at`,
      [id, username, email, hash, displayName]
    );

    const user = result.rows[0];
    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role, displayName: user.display_name },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({ user, token });
  } catch (err) { next(err); }
});

// 登录
router.post('/login', async (req, res, next) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ error: '请输入用户名和密码' });
    }

    const result = await query(
      'SELECT * FROM users WHERE (username = $1 OR email = $1) AND status = $2',
      [username, 'active']
    );
    if (result.rows.length === 0) {
      return res.status(401).json({ error: '用户名或密码错误' });
    }

    const user = result.rows[0];
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: '用户名或密码错误' });
    }

    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role, displayName: user.display_name },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      user: {
        id: user.id, username: user.username, email: user.email,
        displayName: user.display_name, role: user.role, avatarUrl: user.avatar_url,
      },
      token,
    });
  } catch (err) { next(err); }
});

// 获取当前用户
router.get('/me', authenticate, async (req, res, next) => {
  try {
    const result = await query(
      `SELECT id, username, email, display_name, avatar_url, role, created_at, updated_at
       FROM users WHERE id = $1`,
      [req.user.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: '用户不存在' });
    }
    res.json(result.rows[0]);
  } catch (err) { next(err); }
});

module.exports = router;
