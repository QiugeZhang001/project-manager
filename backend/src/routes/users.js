const router = require('express').Router();
const { query } = require('../config/database');
const { authenticate, requireAdmin } = require('../middleware/auth');

// 获取所有用户
router.get('/', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const result = await query(
      'SELECT id, username, email, display_name, avatar_url, role, status, created_at FROM users ORDER BY created_at DESC'
    );
    res.json(result.rows);
  } catch (err) { next(err); }
});

// 获取单个用户
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const result = await query(
      'SELECT id, username, email, display_name, avatar_url, role, created_at FROM users WHERE id = $1',
      [req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: '用户不存在' });
    res.json(result.rows[0]);
  } catch (err) { next(err); }
});

// 搜索用户
router.get('/search/:q', authenticate, async (req, res, next) => {
  try {
    const result = await query(
      `SELECT id, username, display_name, avatar_url FROM users
       WHERE display_name ILIKE $1 OR username ILIKE $1 LIMIT 20`,
      [`%${req.params.q}%`]
    );
    res.json(result.rows);
  } catch (err) { next(err); }
});

module.exports = router;
