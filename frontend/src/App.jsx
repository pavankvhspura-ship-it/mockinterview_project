import { useState, useEffect } from 'react';
import './App.css';

const API_URL = 'https://mockinterview-project.onrender.com/api/entries';

export default function App() {
  const [entries, setEntries] = useState([]);
  const [analytics, setAnalytics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [filterTopic, setFilterTopic] = useState('ALL');

  const [form, setForm] = useState({
    topic: '',
    question: '',
    selfScore: 5,
    peerFeedback: '',
    goal: ''
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await fetch(API_URL);
      const text = await res.text();
      let data = {};
      try {
        data = JSON.parse(text);
      } catch {
        throw new Error('Backend returned an unexpected response.');
      }
      if (!res.ok) throw new Error(data.error || `Server error (${res.status})`);
      setEntries(Array.isArray(data.entries) ? data.entries : []);
      setAnalytics(Array.isArray(data.analytics) ? data.analytics : []);
      setError('');
    } catch (err) {
      setError(`${err.message} (If Render free tier was sleeping, wait 30 seconds and refresh.)`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!form.topic.trim() || !form.question.trim() || !form.goal.trim()) {
      setFormError('Topic, Question, and Goal are required fields.');
      return;
    }
    if (form.selfScore < 1 || form.selfScore > 10) {
      setFormError('Self-assessment score must be between 1 and 10.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save entry');

      setForm({ topic: '', question: '', selfScore: 5, peerFeedback: '', goal: '' });
      await fetchData();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      const res = await fetch(`${API_URL}/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Could not delete entry');
      fetchData();
    } catch (err) {
      setError(err.message);
    }
  };

  const safeAnalytics = Array.isArray(analytics) ? analytics : [];
  const safeEntries = Array.isArray(entries) ? entries : [];
  const weakTopics = safeAnalytics.filter((a) => a && a.needsPractice);
  const filteredEntries = filterTopic === 'ALL'
    ? safeEntries
    : safeEntries.filter((e) => e && e.topic && e.topic.toLowerCase() === filterTopic.toLowerCase());

  return (
    <div className="container">
      <header className="header">
        <h1>MockInterview Journal</h1>
        <p>Log interview questions, track peer feedback, compare attempts, and fix weak topics.</p>
      </header>

      {error && <div className="alert error">{error}</div>}

      <section className="weak-section">
        <h2>Topics Needing More Practice (Avg Score &lt; 6.5)</h2>
        {weakTopics.length === 0 ? (
          <p className="muted">No weak topics flagged right now. Keep logging your practice attempts!</p>
        ) : (
          <div className="badge-grid">
            {weakTopics.map((item) => (
              <div key={item.topic} className="weak-card">
                <span className="weak-title">{item.topic}</span>
                <span>Avg: <strong>{item.avgScore}/10</strong> ({item.attempts} {item.attempts === 1 ? 'attempt' : 'attempts'})</span>
              </div>
            ))}
          </div>
        )}
      </section>

      {safeAnalytics.length > 0 && (
        <section className="card">
          <h2>Attempt Comparison Across Topics</h2>
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Topic</th>
                  <th>Attempts</th>
                  <th>Avg Score</th>
                  <th>Latest Score</th>
                  <th>Progress Trend</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {safeAnalytics.map((a) => (
                  <tr key={a.topic}>
                    <td><strong>{a.topic}</strong></td>
                    <td>{a.attempts}</td>
                    <td>{a.avgScore} / 10</td>
                    <td>{a.latestScore} / 10</td>
                    <td className={a.trend > 0 ? 'pos' : a.trend < 0 ? 'neg' : ''}>
                      {a.attempts === 1 ? 'First Attempt' : a.trend > 0 ? `+${a.trend} Improved` : a.trend < 0 ? `${a.trend} Dropped` : 'No Change'}
                    </td>
                    <td>
                      <span className={`pill ${a.needsPractice ? 'pill-warn' : 'pill-ok'}`}>
                        {a.needsPractice ? 'Needs Practice' : 'On Track'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <div className="main-grid">
        <section className="card">
          <h2>Log Practice Attempt</h2>
          {formError && <div className="alert error">{formError}</div>}
          <form onSubmit={handleSubmit} className="form">
            <label>
              Topic *
              <input
                type="text"
                placeholder="e.g., React Hooks, SQL Joins, C++, DSA"
                value={form.topic}
                onChange={(e) => setForm({ ...form, topic: e.target.value })}
              />
            </label>

            <label>
              Interview Question *
              <textarea
                rows="2"
                placeholder="What question did you practice?"
                value={form.question}
                onChange={(e) => setForm({ ...form, question: e.target.value })}
              />
            </label>

            <label>
              Self-Assessment Score (1–10): <strong>{form.selfScore}</strong>
              <input
                type="range"
                min="1"
                max="10"
                value={form.selfScore}
                onChange={(e) => setForm({ ...form, selfScore: Number(e.target.value) })}
              />
            </label>

            <label>
              Peer / Mentor Feedback
              <textarea
                rows="2"
                placeholder="Notes from mock interviewer or peer..."
                value={form.peerFeedback}
                onChange={(e) => setForm({ ...form, peerFeedback: e.target.value })}
              />
            </label>

            <label>
              Next Action Goal *
              <input
                type="text"
                placeholder="e.g., Revise time complexity before Friday"
                value={form.goal}
                onChange={(e) => setForm({ ...form, goal: e.target.value })}
              />
            </label>

            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : 'Save Reflection'}
            </button>
          </form>
        </section>

        <section className="card">
          <div className="list-header">
            <h2>Practice History ({filteredEntries.length})</h2>
            <select value={filterTopic} onChange={(e) => setFilterTopic(e.target.value)}>
              <option value="ALL">All Topics</option>
              {safeAnalytics.map((a) => (
                <option key={a.topic} value={a.topic}>{a.topic}</option>
              ))}
            </select>
          </div>

          {loading ? (
            <p className="muted">Loading entries...</p>
          ) : filteredEntries.length === 0 ? (
            <p className="muted">No practice reflections logged yet.</p>
          ) : (
            <div className="entries-list">
              {filteredEntries.map((entry) => (
                <div key={entry._id} className="entry-item">
                  <div className="entry-top">
                    <div>
                      <span className="topic-tag">{entry.topic}</span>
                      <span className="attempt-tag">Attempt #{entry.attemptNumber}</span>
                    </div>
                    <div className="entry-actions">
                      <span className={`score-badge ${entry.selfScore < 6.5 ? 'low' : 'high'}`}>
                        Score: {entry.selfScore}/10
                      </span>
                      <button onClick={() => handleDelete(entry._id)} className="btn-del" title="Delete">×</button>
                    </div>
                  </div>
                  <p className="question-text"><strong>Q:</strong> {entry.question}</p>
                  <p className="meta-text"><strong>Peer Feedback:</strong> {entry.peerFeedback}</p>
                  <p className="meta-text"><strong>Goal:</strong> {entry.goal}</p>
                  <small className="date-text">{entry.createdAt ? new Date(entry.createdAt).toLocaleDateString() : ''}</small>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
