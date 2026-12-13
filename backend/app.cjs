const express = require('express');
const { isValidTitle } = require('./assignment-validation.cjs');

function createMemoryStore() {
  const assignments = [];
  let nextId = 1;

  return {
    list() {
      return [...assignments].sort((a, b) => a.dueDate.localeCompare(b.dueDate));
    },
    create(details) {
      const assignment = { id: nextId++, ...details, status: 'To do' };
      assignments.push(assignment);
      return assignment;
    },
    update(id, details) {
      const assignment = assignments.find((item) => item.id === id);
      if (assignment) Object.assign(assignment, details);
      return assignment;
    },
    remove(id) {
      const index = assignments.findIndex((item) => item.id === id);
      if (index === -1) return false;
      assignments.splice(index, 1);
      return true;
    },
  };
}

function validateAssignment(req, res, next) {
  const { title, module, dueDate } = req.body ?? {};

  if (!isValidTitle(title)) {
    return res.status(400).json({ error: 'Assignment title is required.' });
  }

  if (typeof module !== 'string' || module.trim().length === 0) {
    return res.status(400).json({ error: 'Module is required.' });
  }

  if (typeof dueDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
    return res.status(400).json({ error: 'Enter a valid due date in YYYY-MM-DD format.' });
  }

  const date = new Date(dueDate);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== dueDate || dueDate.startsWith('0000-')) {
    return res.status(400).json({ error: 'Enter a valid due date in YYYY-MM-DD format.' });
  }

  req.assignmentDetails = { title: title.trim(), module: module.trim(), dueDate };
  next();
}

function createApp(store = createMemoryStore(), frontendOrigin) {
  const app = express();
  app.use('/api', (req, res, next) => {
    res.vary('Origin');
    if (frontendOrigin && req.get('Origin') === frontendOrigin) {
      res.set('Access-Control-Allow-Origin', frontendOrigin);
      res.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE');
      res.set('Access-Control-Allow-Headers', 'Content-Type');
      if (req.method === 'OPTIONS') return res.sendStatus(204);
    }
    next();
  });
  app.use(express.json());

  app.param('id', (req, res, next, value) => {
    const id = Number(value);
    if (!/^[1-9]\d*$/.test(value) || id > 2147483647) {
      return res.status(404).json({ error: 'Assignment not found.' });
    }
    req.assignmentId = id;
    next();
  });

  app.get('/api/assignments', async (req, res) => {
    return res.json(await store.list());
  });

  app.post('/api/assignments', validateAssignment, async (req, res) => {
    return res.status(201).json(await store.create(req.assignmentDetails));
  });

  app.put('/api/assignments/:id', validateAssignment, async (req, res) => {
    const { status } = req.body;
    if (status !== 'To do' && status !== 'Done') {
      return res.status(400).json({ error: 'Choose To do or Done.' });
    }
    const assignment = await store.update(req.assignmentId, { ...req.assignmentDetails, status });
    if (!assignment) return res.status(404).json({ error: 'Assignment not found.' });
    return res.json(assignment);
  });

  app.delete('/api/assignments/:id', async (req, res) => {
    if (!await store.remove(req.assignmentId)) {
      return res.status(404).json({ error: 'Assignment not found.' });
    }
    return res.sendStatus(204);
  });

  app.use((error, req, res, next) => {
    if (error.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Request must contain valid JSON.' });
    }
    console.error('Assignment API error:', error.message);
    return res.status(500).json({ error: 'The server could not complete the request.' });
  });

  return app;
}

async function start() {
  const { DATABASE_URL, PGSSLROOTCERT, PORT = '3000', NODE_ENV } = process.env;
  if (NODE_ENV === 'production' && !DATABASE_URL) {
    throw new Error('DATABASE_URL is required in production.');
  }

  let store;
  if (DATABASE_URL) {
    const { openPostgres } = require('./postgres.cjs');
    store = openPostgres(DATABASE_URL, PGSSLROOTCERT);
    try {
      await store.initialize();
    } catch (error) {
      await store.close();
      throw error;
    }
  }

  createApp(store, process.env.FRONTEND_ORIGIN).listen(Number(PORT), '0.0.0.0', () => console.log('API listening on port ' + PORT));
}

if (require.main === module) {
  start().catch((error) => {
    console.error('Could not start the assignment API:', error.message);
    process.exitCode = 1;
  });
}

module.exports = { createApp };
