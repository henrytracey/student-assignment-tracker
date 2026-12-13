import test from 'node:test';
import assert from 'node:assert/strict';
import { summarizeDeadlines } from './deadline-summary.js';

test('counts seven calendar days including today across a month boundary', () => {
  const today = new Date(2026, 11, 28, 12);
  const assignments = [
    { dueDate: '2026-12-27', status: 'To do' },
    { dueDate: '2026-12-28', status: 'To do' },
    { dueDate: '2027-01-03', status: 'To do' },
    { dueDate: '2027-01-04', status: 'To do' },
    { dueDate: '2026-12-27', status: 'Done' },
    { dueDate: '2026-12-28', status: 'Done' },
  ];

  assert.deepEqual(summarizeDeadlines(assignments, today), {
    overdue: 1,
    dueSoon: 2,
    done: 2,
  });
});

test('returns zero for every count when the list is empty', () => {
  assert.deepEqual(summarizeDeadlines([]), { overdue: 0, dueSoon: 0, done: 0 });
});
