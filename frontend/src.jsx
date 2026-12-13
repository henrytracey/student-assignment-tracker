import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import 'bootstrap/dist/css/bootstrap.min.css';
import { summarizeDeadlines } from './deadline-summary.js';

const assignmentsUrl = (import.meta.env.VITE_API_URL || '') + '/api/assignments';

function App() {
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    fetch(assignmentsUrl)
      .then((response) => {
        if (!response.ok) throw new Error('Could not load assignments.');
        return response.json();
      })
      .then(setAssignments)
      .catch(() => setLoadError('Could not load assignments. Refresh the page to try again.'))
      .finally(() => setLoading(false));
  }, []);

  async function saveAssignment(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    setSaving(true);
    setSaveError('');

    try {
      const response = await fetch(editing ? assignmentsUrl + '/' + editing.id : assignmentsUrl, {
        method: editing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not add the assignment.');

      setAssignments((current) =>
        [...current.filter(({ id }) => id !== result.id), result].sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      );
      form.reset();
      setEditing(null);
    } catch (error) {
      setSaveError(error instanceof TypeError || error instanceof SyntaxError
        ? 'Could not connect to the API. Try again.'
        : error.message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteAssignment(assignment) {
    if (!window.confirm('Delete "' + assignment.title + '"?')) return;
    setSaving(true);
    setSaveError('');
    try {
      const response = await fetch(assignmentsUrl + '/' + assignment.id, { method: 'DELETE' });
      if (!response.ok) throw new Error('Could not delete the assignment.');
      setAssignments((current) => current.filter(({ id }) => id !== assignment.id));
      if (editing?.id === assignment.id) setEditing(null);
    } catch {
      setSaveError('Could not delete the assignment. Try again.');
    } finally {
      setSaving(false);
    }
  }

  const { overdue, dueSoon, done } = summarizeDeadlines(assignments);

  return (
    <main className="container py-5" style={{ maxWidth: '850px' }}>
      <h1 className="mb-4">Student Assignment Tracker</h1>
      {!loading && !loadError && (
        <dl className="row g-2 mb-4" aria-label="Deadline summary">
          {[
            ['Overdue', overdue],
            ['Due in the next 7 days', dueSoon],
            ['Done', done],
          ].map(([label, count]) => (
            <div className="col-4" key={label}>
              <div className="card card-body h-100">
                <dt>{label}</dt>
                <dd className="fs-4 mb-0">{count}</dd>
              </div>
            </div>
          ))}
        </dl>
      )}
      <form className="card card-body mb-4" key={editing?.id ?? 'new'} onSubmit={saveAssignment}>
        <h2 className="h5 mb-3">{editing ? 'Edit assignment' : 'Add an assignment'}</h2>
        <fieldset className="row g-3" disabled={loading || saving || !!loadError}>
          <div className="col-md-5">
            <label className="form-label" htmlFor="title">Title</label>
            <input className="form-control" id="title" name="title" defaultValue={editing?.title ?? ''} required />
          </div>
          <div className="col-md-4">
            <label className="form-label" htmlFor="module">Module</label>
            <input className="form-control" id="module" name="module" defaultValue={editing?.module ?? ''} required />
          </div>
          <div className="col-md-3">
            <label className="form-label" htmlFor="dueDate">Due date</label>
            <input className="form-control" id="dueDate" name="dueDate" defaultValue={editing?.dueDate ?? ''} type="date" required />
          </div>
          {editing && (
            <div className="col-md-4">
              <label className="form-label" htmlFor="status">Status</label>
              <select className="form-select" id="status" name="status" defaultValue={editing.status}>
                <option>To do</option>
                <option>Done</option>
              </select>
            </div>
          )}
          <div className="col-12">
            <button className="btn btn-primary" type="submit">
              {editing ? 'Save changes' : 'Add assignment'}
            </button>
            {editing && <button className="btn btn-outline-secondary ms-2" type="button" onClick={() => {
              setEditing(null);
              setSaveError('');
            }}>Cancel</button>}
          </div>
        </fieldset>
        {saveError && <p className="alert alert-danger mt-3 mb-0" role="alert">{saveError}</p>}
      </form>

      <h2 className="h5">Assignments</h2>
      {loading && <p role="status">Loading assignments...</p>}
      {loadError && <p className="alert alert-danger" role="alert">{loadError}</p>}
      {!loading && !loadError && assignments.length === 0 && <p>No assignments yet.</p>}
      {assignments.length > 0 && (
        <div className="table-responsive rounded border">
          <table className="table mb-0">
            <thead>
              <tr><th>Title</th><th>Module</th><th>Due date</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {assignments.map(({ id, title, module, dueDate, status }) => (
                <tr key={id}><td>{title}</td><td>{module}</td><td>{dueDate}</td><td>{status}</td>
                  <td className="text-nowrap">
                    <button className="btn btn-sm btn-outline-primary me-2" disabled={saving} onClick={() => {
                      setEditing({ id, title, module, dueDate, status });
                      setSaveError('');
                    }}>Edit</button>
                    <button className="btn btn-sm btn-outline-danger" disabled={saving} onClick={() => deleteAssignment({ id, title })}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);
