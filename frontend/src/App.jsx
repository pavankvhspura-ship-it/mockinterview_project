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
    : safeEntries.filter((e) => e && e.topic && e
