const router = require('express').Router();
const { query } = require('../config/database');
const { authenticate } = require('../middleware/auth');

// 创建会议
router.post('/', authenticate, async (req, res, next) => {
  try {
    const { projectId, title, date, duration, location, agenda, attendees } = req.body;
    const result = await query(
      `INSERT INTO meetings (project_id, title, date, duration, location, agenda, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [projectId, title, date, duration || 60, location, agenda, req.user.id]
    );
    const meeting = result.rows[0];

    // 添加参会人
    if (attendees && attendees.length > 0) {
      for (const userId of attendees) {
        await query(
          'INSERT INTO meeting_attendees (meeting_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
          [meeting.id, userId]
        );
      }
    }

    res.status(201).json(meeting);
  } catch (err) { next(err); }
});

// 获取会议列表
router.get('/', authenticate, async (req, res, next) => {
  try {
    const { projectId, status } = req.query;
    let sql = `SELECT m.*, u.display_name as creator_name,
               (SELECT COUNT(*) FROM meeting_attendees WHERE meeting_id = m.id) as attendee_count
              FROM meetings m JOIN users u ON m.created_by = u.id WHERE 1=1`;
    const params = [];
    let idx = 1;

    if (projectId) { sql += ` AND m.project_id = $${idx++}`; params.push(projectId); }
    if (status) { sql += ` AND m.status = $${idx++}`; params.push(status); }

    sql += ' ORDER BY m.date DESC';

    const result = await query(sql, params);
    res.json(result.rows);
  } catch (err) { next(err); }
});

// 获取会议详情
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const result = await query(
      `SELECT m.*, u.display_name as creator_name
       FROM meetings m JOIN users u ON m.created_by = u.id WHERE m.id = $1`,
      [req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: '会议不存在' });

    const attendees = await query(
      `SELECT u.id, u.display_name, u.avatar_url, ma.attended
       FROM meeting_attendees ma JOIN users u ON ma.user_id = u.id
       WHERE ma.meeting_id = $1`,
      [req.params.id]
    );

    res.json({ ...result.rows[0], attendees: attendees.rows });
  } catch (err) { next(err); }
});

// 更新会议（含纪要）
router.put('/:id', authenticate, async (req, res, next) => {
  try {
    const { title, date, duration, location, agenda, notes, summary, status } = req.body;
    const result = await query(
      `UPDATE meetings SET
        title = COALESCE($1, title), date = COALESCE($2, date),
        duration = COALESCE($3, duration), location = COALESCE($4, location),
        agenda = COALESCE($5, agenda), notes = COALESCE($6, notes),
        summary = COALESCE($7, summary), status = COALESCE($8, status),
        updated_at = NOW()
       WHERE id = $9 RETURNING *`,
      [title, date, duration, location, agenda, notes, summary, status, req.params.id]
    );
    res.json(result.rows[0]);
  } catch (err) { next(err); }
});

// 自动生成会议纪要摘要（简易版）
router.post('/:id/generate-summary', authenticate, async (req, res, next) => {
  try {
    const meeting = await query('SELECT * FROM meetings WHERE id = $1', [req.params.id]);
    if (meeting.rows.length === 0) return res.status(404).json({ error: '会议不存在' });
    const m = meeting.rows[0];

    const attendees = await query(
      `SELECT string_agg(u.display_name, '、') as names
       FROM meeting_attendees ma JOIN users u ON ma.user_id = u.id
       WHERE ma.meeting_id = $1`,
      [req.params.id]
    );

    // 简单结构化摘要
    const summary = [
      `# ${m.title} 会议纪要`,
      ``,
      `**日期：** ${new Date(m.date).toLocaleString('zh-CN')}`,
      `**参会人：** ${attendees.rows[0]?.names || '未记录'}`,
      ``,
      `## 会议议程`,
      m.agenda || '未记录',
      ``,
      `## 会议内容`,
      m.notes || '未记录',
      ``,
      `## 会议结论`,
      m.summary || '',
      ``,
      `---`,
      `*由系统自动生成*`,
    ].join('\n');

    await query('UPDATE meetings SET summary = $1, updated_at = NOW() WHERE id = $2',
      [summary, req.params.id]);

    res.json({ summary });
  } catch (err) { next(err); }
});

// 删除会议
router.delete('/:id', authenticate, async (req, res, next) => {
  try {
    await query('DELETE FROM meetings WHERE id = $1', [req.params.id]);
    res.json({ message: '会议已删除' });
  } catch (err) { next(err); }
});

module.exports = router;
