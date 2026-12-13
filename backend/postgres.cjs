const fs = require('node:fs');
const { Pool } = require('pg');

function openPostgres(connectionString, caFile) {
  const pool = new Pool({
    connectionString,
    ssl: caFile ? { ca: fs.readFileSync(caFile, 'utf8') } : undefined,
  });
  const fields = "id, title, module, to_char(due_date, 'YYYY-MM-DD') AS \"dueDate\", status";

  return {
    async initialize() {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS assignments (
          id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
          title text NOT NULL CHECK (btrim(title) <> ''),
          module text NOT NULL CHECK (btrim(module) <> ''),
          due_date date NOT NULL,
          status text NOT NULL DEFAULT 'To do' CHECK (status IN ('To do', 'Done'))
        )
      `);
    },
    async list() {
      const result = await pool.query(`SELECT ${fields} FROM assignments ORDER BY due_date, id`);
      return result.rows;
    },
    async create({ title, module, dueDate }) {
      const result = await pool.query(
        `INSERT INTO assignments (title, module, due_date) VALUES ($1, $2, $3) RETURNING ${fields}`,
        [title, module, dueDate]
      );
      return result.rows[0];
    },
    async update(id, { title, module, dueDate, status }) {
      const result = await pool.query(
        `UPDATE assignments SET title = $2, module = $3, due_date = $4, status = $5
          WHERE id = $1 RETURNING ${fields}`,
        [id, title, module, dueDate, status]
      );
      return result.rows[0];
    },
    async remove(id) {
      const result = await pool.query('DELETE FROM assignments WHERE id = $1', [id]);
      return result.rowCount > 0;
    },
    close() {
      return pool.end();
    },
  };
}

module.exports = { openPostgres };
