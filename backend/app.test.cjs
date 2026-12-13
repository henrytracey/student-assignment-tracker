const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { createApp } = require('./app.cjs');

test('POST /api/assignments rejects a blank title', async (t) => {
  const server = createApp().listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');

  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/assignments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: '   ' }),
  });

  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: 'Assignment title is required.' });
});

test('validates assignment details and lists the saved assignment', async (t) => {
  const server = createApp().listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');

  const url = `http://127.0.0.1:${server.address().port}/api/assignments`;
  const postAssignment = (assignment) => fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(assignment),
  });
  const input = { title: ' Cloud project ', module: ' CAD ', dueDate: '2026-12-16' };

  const missingModule = await postAssignment({ ...input, module: ' ' });
  assert.equal(missingModule.status, 400);
  assert.deepEqual(await missingModule.json(), { error: 'Module is required.' });

  const impossibleDate = await postAssignment({ ...input, dueDate: '2026-02-30' });
  assert.equal(impossibleDate.status, 400);
  assert.deepEqual(await impossibleDate.json(), { error: 'Enter a valid due date in YYYY-MM-DD format.' });

  const created = await postAssignment(input);
  assert.equal(created.status, 201);
  const assignment = await created.json();
  assert.deepEqual(assignment, {
    id: 1,
    title: 'Cloud project',
    module: 'CAD',
    dueDate: '2026-12-16',
    status: 'To do',
  });

  const list = await fetch(url);
  assert.equal(list.status, 200);
  assert.deepEqual(await list.json(), [assignment]);

  const itemUrl = url + '/' + assignment.id;
  const edited = await fetch(itemUrl, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...input, title: 'Updated project', status: 'Done' }),
  });
  assert.equal(edited.status, 200);
  assert.deepEqual(await edited.json(), { ...assignment, title: 'Updated project', status: 'Done' });

  assert.equal((await fetch(itemUrl, { method: 'DELETE' })).status, 204);
  assert.deepEqual(await (await fetch(url)).json(), []);
  assert.equal((await fetch(itemUrl, { method: 'DELETE' })).status, 404);
});
