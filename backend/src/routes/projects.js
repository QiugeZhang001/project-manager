const router = require('express').Router();
const { query } = require('../config/database');
const { authenticate } = require('../middleware/auth');

// 获取项目列表
router.get('/', authenticate, async (req, res, next) => {
  try {
    const userId = req.user.id;
    const result = await query(
      `SELECT p.*, u.display_name as creator_name,
        (SELECT COUNT(*) FROM project_members WHERE project_id = p.id) as member_count,
        (SELECT COUNT(*) FROM tasks WHERE project_id = p.id) as task_count,
        (SELECT COUNT(*) FROM tasks WHERE project_id = p.id AND status = 'done') as done_count
       FROM projects p
       JOIN users u ON p.created_by = u.id
       JOIN project_members pm ON p.id = pm.project_id AND pm.user_id = $1
       ORDER BY p.updated_at DESC`,
      [userId]
    );
    res.json(result.rows);
  } catch (err) { next(err); }
});

// 创建项目
router.post('/', authenticate, async (req, res, next) => {
  try {
    const { name, description, startDate, endDate, priority } = req.body;
    const result = await query(
      `INSERT INTO projects (name, description, start_date, end_date, priority, created_by)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [name, description, startDate, endDate, priority || 'medium', req.user.id]
    );
    const project = result.rows[0];
    // 自动将创建者加入项目
    await query(
      'INSERT INTO project_members (project_id, user_id, role) VALUES ($1, $2, $3)',
      [project.id, req.user.id, 'owner']
    );
    res.status(201).json(project);
  } catch (err) { next(err); }
});

// 获取项目详情
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const result = await query(
      `SELECT p.*, u.display_name as creator_name
       FROM projects p JOIN users u ON p.created_by = u.id
       WHERE p.id = $1`,
      [req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: '项目不存在' });
    res.json(result.rows[0]);
  } catch (err) { next(err); }
});

// 更新项目
router.put('/:id', authenticate, async (req, res, next) => {
  try {
    const { name, description, status, priority, startDate, endDate } = req.body;
    const result = await query(
      `UPDATE projects SET name = COALESCE($1, name), description = COALESCE($2, description),
        status = COALESCE($3, status), priority = COALESCE($4, priority),
        start_date = COALESCE($5, start_date), end_date = COALESCE($6, end_date),
        updated_at = NOW() WHERE id = $7 RETURNING *`,
      [name, description, status, priority, startDate, endDate, req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: '项目不存在' });
    res.json(result.rows[0]);
  } catch (err) { next(err); }
});

// 删除项目
router.delete('/:id', authenticate, async (req, res, next) => {
  try {
    await query('DELETE FROM projects WHERE id = $1', [req.params.id]);
    res.json({ message: '项目已删除' });
  } catch (err) { next(err); }
});

// 项目成员
router.get('/:id/members', authenticate, async (req, res, next) => {
  try {
    const result = await query(
      `SELECT u.id, u.username, u.display_name, u.avatar_url, pm.role, pm.joined_at
       FROM project_members pm JOIN users u ON pm.user_id = u.id
       WHERE pm.project_id = $1 ORDER BY pm.joined_at`,
      [req.params.id]
    );
    res.json(result.rows);
  } catch (err) { next(err); }
});

router.post('/:id/members', authenticate, async (req, res, next) => {
  try {
    const { userId, role } = req.body;
    await query(
      'INSERT INTO project_members (project_id, user_id, role) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING',
      [req.params.id, userId, role || 'member']
    );
    res.status(201).json({ message: '成员已添加' });
  } catch (err) { next(err); }
});

router.delete('/:id/members/:userId', authenticate, async (req, res, next) => {
  try {
    await query(
      'DELETE FROM project_members WHERE project_id = $1 AND user_id = $2',
      [req.params.id, req.params.userId]
    );
    res.json({ message: '成员已移除' });
  } catch (err) { next(err); }
});

module.exports = router;
