const router = require('express').Router();
const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { query } = require('../config/database');
const { authenticate } = require('../middleware/auth');
const fs = require('fs');

const uploadDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${uuidv4()}${ext}`);
  },
});
const upload = multer({ storage, limits: { fileSize: 100 * 1024 * 1024 } });

// 上传文件
router.post('/upload', authenticate, upload.single('file'), async (req, res, next) => {
  try {
    const { projectId, taskId } = req.body;
    const file = req.file;
    if (!file) return res.status(400).json({ error: '请选择文件' });

    const ext = path.extname(file.originalname).toLowerCase();
    let fileType = 'other';
    if (['.doc','.docx','.pdf','.txt','.md'].includes(ext)) fileType = 'document';
    else if (['.jpg','.jpeg','.png','.gif','.svg'].includes(ext)) fileType = 'image';
    else if (['.xls','.xlsx','.csv'].includes(ext)) fileType = 'spreadsheet';
    else if (['.ppt','.pptx'].includes(ext)) fileType = 'presentation';
    else if (['.js','.py','.java','.ts','.dart','.html','.css'].includes(ext)) fileType = 'code';

    const result = await query(
      `INSERT INTO files (project_id, task_id, uploader_id, original_name, stored_name, mime_type, size_bytes, file_type)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [projectId, taskId, req.user.id, file.originalname, file.filename, file.mimetype, file.size, fileType]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) { next(err); }
});

// 获取文件列表
router.get('/', authenticate, async (req, res, next) => {
  try {
    const { projectId, taskId } = req.query;
    let sql = `SELECT f.*, u.display_name as uploader_name FROM files f
               JOIN users u ON f.uploader_id = u.id WHERE 1=1`;
    const params = [];
    let idx = 1;

    if (projectId) { sql += ` AND f.project_id = $${idx++}`; params.push(projectId); }
    if (taskId) { sql += ` AND f.task_id = $${idx++}`; params.push(taskId); }

    sql += ' ORDER BY f.created_at DESC';

    const result = await query(sql, params);
    res.json(result.rows);
  } catch (err) { next(err); }
});

// 下载文件
router.get('/download/:id', authenticate, async (req, res, next) => {
  try {
    const result = await query('SELECT * FROM files WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: '文件不存在' });
    const file = result.rows[0];
    const filePath = path.join(uploadDir, file.stored_name);
    if (!fs.existsSync(filePath)) return res.status(404).json({ error: '文件已被删除' });
    res.download(filePath, file.original_name);
  } catch (err) { next(err); }
});

// 删除文件
router.delete('/:id', authenticate, async (req, res, next) => {
  try {
    const result = await query('SELECT * FROM files WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: '文件不存在' });
    const file = result.rows[0];
    const filePath = path.join(uploadDir, file.stored_name);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    await query('DELETE FROM files WHERE id = $1', [req.params.id]);
    res.json({ message: '文件已删除' });
  } catch (err) { next(err); }
});

module.exports = router;
