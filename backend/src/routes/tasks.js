const router = require('express').Router();
const { query } = require('../config/database');
const { authenticate } = require('../middleware/auth');

// 获取任务列表
router.get('/', authenticate, async (req, res, next) => {
  try {
    const { projectId, assigneeId, status } = req.query;
    let sql = `SELECT t.*, u.display_name as assignee_name, u.avatar_url as assignee_avatar,
               (SELECT COUNT(*) FROM tasks WHERE parent_id = t.id) as subtask_count
              FROM tasks t LEFT JOIN users u ON t.assignee_id = u.id WHERE 1=1`;
    const params = [];
    let idx = 1;

    if (projectId) { sql += ` AND t.project_id = $${idx++}`; params.push(projectId); }
    if (assigneeId) { sql += ` AND t.assignee_id = $${idx++}`; params.push(assigneeId); }
    if (status) { sql += ` AND t.status = $${idx++}`; params.push(status); }

    sql += ' ORDER BY t.sort_order, t.created_at DESC';

    const result = await query(sql, params);
    res.json(result.rows);
  } catch (err) { next(err); }
});

// 创建任务
router.post('/', authenticate, async (req, res, next) => {
  try {
    const { projectId, parentId, title, description, assigneeId,
            priority, startDate, dueDate, estimatedHours } = req.body;
    const result = await query(
      `INSERT INTO tasks (project_id, parent_id, title, description, assignee_id,
        creator_id, priority, start_date, due_date, estimated_hours)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING *`,
      [projectId, parentId, title, description, assigneeId,
       req.user.id, priority || 'medium', startDate, dueDate, estimatedHours]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) { next(err); }
});

// 更新任务
router.put('/:id', authenticate, async (req, res, next) => {
  try {
    const { title, description, status, priority, assigneeId,
            startDate, dueDate, estimatedHours, actualHours, sortOrder } = req.body;
    const result = await query(
      `UPDATE tasks SET
        title = COALESCE($1, title), description = COALESCE($2, description),
        status = COALESCE($3, status), priority = COALESCE($4, priority),
        assignee_id = COALESCE($5, assignee_id),
        start_date = COALESCE($6, start_date), due_date = COALESCE($7, due_date),
        estimated_hours = COALESCE($8, estimated_hours),
        actual_hours = COALESCE($9, actual_hours),
        sort_order = COALESCE($10, sort_order),
        updated_at = NOW()
       WHERE id = $11 RETURNING *`,
      [title, description, status, priority, assigneeId,
       startDate, dueDate, estimatedHours, actualHours, sortOrder, req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: '任务不存在' });
    // 更新任务进度后，更新项目进度
    if (status) {
      const task = result.rows[0];
      const prog = await query(
        `SELECT COUNT(*) as total, COUNT(*) FILTER (WHERE status = 'done') as done
         FROM tasks WHERE project_id = $1`,
        [task.project_id]
      );
      const { total, done } = prog.rows[0];
      const progress = total > 0 ? Math.round((done / total) * 10000) / 100 : 0;
      await query('UPDATE projects SET progress = $1, updated_at = NOW() WHERE id = $2',
        [progress, task.project_id]);
    }
    res.json(result.rows[0]);
  } catch (err) { next(err); }
});

// 删除任务
router.delete('/:id', authenticate, async (req, res, next) => {
  try {
    await query('DELETE FROM tasks WHERE id = $1', [req.params.id]);
    res.json({ message: '任务已删除' });
  } catch (err) { next(err); }
});

// 批量更新任务排序/状态
router.put('/batch/update', authenticate, async (req, res, next) => {
  try {
    const { tasks } = req.body;
    for (const t of tasks) {
      await query(
        'UPDATE tasks SET status = $1, sort_order = $2, updated_at = NOW() WHERE id = $3',
        [t.status, t.sortOrder || 0, t.id]
      );
    }
    res.json({ message: '批量更新完成', count: tasks.length });
  } catch (err) { next(err); }
});

module.exports = router;
