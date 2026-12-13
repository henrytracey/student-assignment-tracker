function dateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return year + '-' + month + '-' + day;
}

export function summarizeDeadlines(assignments, now = new Date()) {
  const today = dateKey(now);
  const lastDay = new Date(now);
  lastDay.setDate(lastDay.getDate() + 6);
  const windowEnd = dateKey(lastDay);
  const counts = { overdue: 0, dueSoon: 0, done: 0 };

  for (const assignment of assignments) {
    if (assignment.status === 'Done') {
      counts.done++;
    } else if (assignment.dueDate < today) {
      counts.overdue++;
    } else if (assignment.dueDate <= windowEnd) {
      counts.dueSoon++;
    }
  }

  return counts;
}
