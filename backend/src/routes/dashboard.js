const router = require('express').Router();
const { query } = require('../config/database');
const { authenticate } = require('../middleware/auth');

// 我的概览
router.get('/my-overview', authenticate, async (req, res, next) => {
  try {
    const userId = req.user.id;

    // 我的项目数
    const projects = await query(
      'SELECT COUNT(*) FROM project_members WHERE user_id = $1', [userId]
    );

    // 我的任务
    const tasks = await query(
      `SELECT
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE status = 'todo') as todo,
        COUNT(*) FILTER (WHERE status = 'in_progress') as in_progress,
        COUNT(*) FILTER (WHERE status = 'review') as review,
        COUNT(*) FILTER (WHERE status = 'done') as done
       FROM tasks WHERE assignee_id = $1`, [userId]
    );

    // 近期任务
    const recentTasks = await query(
      `SELECT t.*, p.name as project_name
       FROM tasks t JOIN projects p ON t.project_id = p.id
       WHERE t.assignee_id = $1 AND t.status != 'done'
       ORDER BY t.due_date ASC NULLS LAST LIMIT 10`, [userId]
    );

    // 近期会议
    const upcomingMeetings = await query(
      `SELECT m.*, p.name as project_name
       FROM meetings m JOIN projects p ON m.project_id = p.id
       WHERE m.date >= NOW() AND m.status = 'scheduled'
       ORDER BY m.date ASC LIMIT 5`
    );

    // 周报/日报统计
    const thisWeek = await query(
      `SELECT COUNT(*) FROM daily_reports
       WHERE user_id = $1 AND report_date >= date_trunc('week', NOW())`, [userId]
    );

    res.json({
      projectCount: parseInt(projects.rows[0].count),
      tasks: tasks.rows[0],
      recentTasks: recentTasks.rows,
      upcomingMeetings: upcomingMeetings.rows,
      thisWeekReports: parseInt(thisWeek.rows[0].count),
    });
  } catch (err) { next(err); }
});

// 项目概览（管理员用）
router.get('/project-overview', authenticate, async (req, res, next) => {
  try {
    const result = await query(
      `SELECT
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE status = 'active') as active,
        COUNT(*) FILTER (WHERE status = 'completed') as completed,
        COUNT(*) FILTER (WHERE status = 'planning') as planning,
        ROUND(AVG(progress), 1) as avg_progress
       FROM projects`
    );
    res.json(result.rows[0]);
  } catch (err) { next(err); }
});

// 团队日报概览
router.get('/team-reports', authenticate, async (req, res, next) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const result = await query(
      `SELECT d.*, u.display_name, u.avatar_url
       FROM daily_reports d JOIN users u ON d.user_id = u.id
       WHERE d.report_date = $1 ORDER BY d.created_at DESC`,
      [today]
    );
    res.json(result.rows);
  } catch (err) { next(err); }
});

// 任务完成趋势（近7天）
router.get('/task-trends', authenticate, async (req, res, next) => {
  try {
    const result = await query(
      `SELECT DATE(updated_at) as date, COUNT(*) as done_count
       FROM tasks WHERE status = 'done' AND updated_at >= NOW() - INTERVAL '7 days'
       GROUP BY DATE(updated_at) ORDER BY date`
    );
    res.json(result.rows);
  } catch (err) { next(err); }
});

module.exports = router;
