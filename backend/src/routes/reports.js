const router = require('express').Router();
const { query } = require('../config/database');
const { authenticate } = require('../middleware/auth');

// 提交日报
router.post('/daily', authenticate, async (req, res, next) => {
  try {
    const { reportDate, content, completedTasks, pendingTasks, issues, planForTomorrow } = req.body;
    const result = await query(
      `INSERT INTO daily_reports (user_id, report_date, content, completed_tasks, pending_tasks, issues, plan_for_tomorrow)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (user_id, report_date) DO UPDATE SET
        content = EXCLUDED.content, completed_tasks = EXCLUDED.completed_tasks,
        pending_tasks = EXCLUDED.pending_tasks, issues = EXCLUDED.issues,
        plan_for_tomorrow = EXCLUDED.plan_for_tomorrow, updated_at = NOW()
       RETURNING *`,
      [req.user.id, reportDate, content, completedTasks, pendingTasks, issues, planForTomorrow]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) { next(err); }
});

// 获取日报列表
router.get('/daily', authenticate, async (req, res, next) => {
  try {
    const { userId, projectId, startDate, endDate, page = 1, limit = 30 } = req.query;
    let sql = `SELECT d.*, u.display_name, u.avatar_url FROM daily_reports d JOIN users u ON d.user_id = u.id WHERE 1=1`;
    const params = [];
    let idx = 1;

    if (userId) { sql += ` AND d.user_id = $${idx++}`; params.push(userId); }
    if (startDate) { sql += ` AND d.report_date >= $${idx++}`; params.push(startDate); }
    if (endDate) { sql += ` AND d.report_date <= $${idx++}`; params.push(endDate); }

    sql += ` ORDER BY d.report_date DESC LIMIT $${idx++} OFFSET $${idx++}`;
    params.push(limit, (page - 1) * limit);

    const result = await query(sql, params);
    res.json(result.rows);
  } catch (err) { next(err); }
});

// 提交周报
router.post('/weekly', authenticate, async (req, res, next) => {
  try {
    const { projectId, weekStart, weekEnd, summary, achievements, challenges, nextWeekPlan } = req.body;
    const result = await query(
      `INSERT INTO weekly_reports (user_id, project_id, week_start, week_end, summary, achievements, challenges, next_week_plan)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [req.user.id, projectId, weekStart, weekEnd, summary, achievements, challenges, nextWeekPlan]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) { next(err); }
});

// 获取周报列表
router.get('/weekly', authenticate, async (req, res, next) => {
  try {
    const { projectId, userId } = req.query;
    let sql = `SELECT w.*, u.display_name FROM weekly_reports w
               JOIN users u ON w.user_id = u.id WHERE 1=1`;
    const params = [];
    let idx = 1;

    if (projectId) { sql += ` AND w.project_id = $${idx++}`; params.push(projectId); }
    if (userId) { sql += ` AND w.user_id = $${idx++}`; params.push(userId); }

    sql += ' ORDER BY w.week_start DESC';

    const result = await query(sql, params);
    res.json(result.rows);
  } catch (err) { next(err); }
});

// 自动生成日报/周报汇总
router.get('/summary', authenticate, async (req, res, next) => {
  try {
    const { projectId, startDate, endDate, type = 'daily' } = req.query;
    let result;

    if (type === 'daily') {
      result = await query(
        `SELECT d.report_date,
          COUNT(DISTINCT d.user_id) as report_count,
          STRING_AGG(DISTINCT u.display_name, '、') as reporters,
          STRING_AGG(DISTINCT d.issues, E'\n') FILTER (WHERE d.issues IS NOT NULL) as all_issues
         FROM daily_reports d
         JOIN users u ON d.user_id = u.id
         WHERE d.report_date >= $1 AND d.report_date <= $2
         GROUP BY d.report_date ORDER BY d.report_date DESC`,
        [startDate, endDate]
      );
    } else {
      result = await query(
        `SELECT w.week_start, w.week_end,
          COUNT(DISTINCT w.user_id) as report_count,
          STRING_AGG(DISTINCT u.display_name, '、') as reporters
         FROM weekly_reports w
         JOIN users u ON w.user_id = u.id
         WHERE w.week_start >= $1 AND w.week_end <= $2
         ${projectId ? 'AND w.project_id = $3' : ''}
         GROUP BY w.week_start, w.week_end ORDER BY w.week_start DESC`,
        projectId ? [startDate, endDate, projectId] : [startDate, endDate]
      );
    }

    res.json(result.rows);
  } catch (err) { next(err); }
});

module.exports = router;
