require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

async function migrate() {
  const client = await pool.connect();
  try {
    const sql = fs.readFileSync(
      path.join(__dirname, '../../migrations/001_initial.sql'),
      'utf8'
    );
    await client.query(sql);
    console.log('✅ 数据库迁移完成');
  } catch (err) {
    console.error('❌ 迁移失败:', err.message);
  } finally {
    client.release();
    await pool.end();
  }
}

migrate();
