require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const Entry = require('./models/Entry');

const app = express();

// Allow requests from any Vercel/localhost frontend
app.use(cors({ origin: '*' }));
app.use(express.json());

// Connect to MongoDB Atlas
const MONGO_URI = process.env.MONGO_URI || 'mongodb+srv://pavankvhspura_db_user:u6P7CiZFCHK8qa0I@cluster0.odsf226.mongodb.net/mockinterview?retryWrites=true&w=majority';

mongoose.connect(MONGO_URI)
  .then(() => console.log('MongoDB Atlas Connected Successfully'))
  .catch((err) => console.error('MongoDB Connection Error:', err.message));

// Health check route (verifies Render deployment immediately)
app.get('/', (req, res) => {
  res.json({ status: 'OK', message: 'MockInterview Journal API is running' });
});

// GET all entries + Topic Analytics (Weakness & Comparison Engine)
app.get('/api/entries', async (req, res, next) => {
  try {
    const entries = await Entry.find().sort({ createdAt: -1 });

    const topicMap = {};
    entries.forEach((item) => {
      const key = item.topic.trim().toLowerCase();
      if (!topicMap[key]) {
        topicMap[key] = {
          topic: item.topic.trim(),
          scores: [],
          totalScore: 0,
          count: 0
        };
      }
      topicMap[key].scores.push({ score: item.selfScore, date: item.createdAt });
      topicMap[key].totalScore += item.selfScore;
      topicMap[key].count += 1;
    });

    const analytics = Object.values(topicMap).map((t) => {
      const avgScore = Number((t.totalScore / t.count).toFixed(1));
      const latestScore = t.scores[0].score;
      const firstScore = t.scores[t.scores.length - 1].score;
      const trend = t.count > 1 ? latestScore - firstScore : 0;

      return {
        topic: t.topic,
        attempts: t.count,
        avgScore,
        latestScore,
        trend,
        needsPractice: avgScore < 6.5
      };
    });

    res.json({ entries, analytics });
  } catch (err) {
    next(err);
  }
});

// POST a new practice entry
app.post('/api/entries', async (req, res, next) => {
  try {
    const { topic, question, selfScore, peerFeedback, goal } = req.body;

    if (!topic || !topic.trim()) {
      return res.status(400).json({ error: 'Topic is required' });
    }

    // Escape special regex characters (like C++ or Node.js)
    const escapedTopic = topic.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const existingCount = await Entry.countDocuments({
      topic: { $regex: new RegExp(`^${escapedTopic}$`, 'i') }
    });

    const newEntry = await Entry.create({
      topic: topic.trim(),
      question,
      selfScore: Number(selfScore),
      peerFeedback: peerFeedback && peerFeedback.trim() ? peerFeedback.trim() : 'No peer feedback recorded',
      goal,
      attemptNumber: existingCount + 1
    });

    res.status(201).json(newEntry);
  } catch (err) {
    next(err);
  }
});

// DELETE an entry
app.delete('/api/entries/:id', async (req, res, next) => {
  try {
    const deleted = await Entry.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Entry not found' });
    res.json({ message: 'Entry deleted' });
  } catch (err) {
    next(err);
  }
});

// Centralized Error Handling Middleware
app.use((err, req, res, next) => {
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ error: messages.join(', ') });
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ error: 'Invalid ID format' });
  }
  console.error(err);
  res.status(500).json({ error: 'Internal Server Error' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));