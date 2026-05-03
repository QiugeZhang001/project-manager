const jwt = require('jsonwebtoken');
const { query } = require('../config/database');

// 验证JWT令牌
function authenticate(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: '未提供认证令牌' });
  }
  try {
    const token = header.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: '令牌无效或已过期' });
  }
}

// 检查项目权限
async function checkProjectAccess(req, res, next) {
  const { projectId } = req.params;
  if (!projectId) return next();
  try {
    const result = await query(
      'SELECT role FROM project_members WHERE project_id = $1 AND user_id = $2',
      [projectId, req.user.id]
    );
    if (result.rows.length === 0) {
      return res.status(403).json({ error: '您不是该项目成员' });
    }
    req.memberRole = result.rows[0].role;
    next();
  } catch (err) {
    next(err);
  }
}

// 管理员权限
function requireAdmin(req, res, next) {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: '需要管理员权限' });
  }
  next();
}

module.exports = { authenticate, checkProjectAccess, requireAdmin };
