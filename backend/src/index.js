require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const { initDatabase } = require('./config/database');
const errorHandler = require('./middleware/errorHandler');

const app = express();
const PORT = process.env.PORT || 3000;

// 中间件
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// API 路由
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/projects', require('./routes/projects'));
app.use('/api/tasks', require('./routes/tasks'));
app.use('/api/reports', require('./routes/reports'));
app.use('/api/meetings', require('./routes/meetings'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/files', require('./routes/files'));

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ===== 托管前端静态文件 =====
const staticDir = path.join(__dirname, '../../frontend/build/web');
app.use(express.static(staticDir));

// SPA 回退：所有非 API 路径返回 index.html
app.get(/^\/(?!api\/).*/, (req, res) => {
  res.sendFile(path.join(staticDir, 'index.html'));
});

// 错误处理
app.use(errorHandler);

// 启动
app.listen(PORT, '0.0.0.0', () => {
  console.log(`✅ 项目管理服务已启动: http://0.0.0.0:${PORT}`);
  console.log(`📁 静态文件目录: ${staticDir}`);
  console.log(`🔗 API: http://0.0.0.0:${PORT}/api`);
});
