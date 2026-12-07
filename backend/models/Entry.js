const mongoose = require('mongoose');

const entrySchema = new mongoose.Schema({
  topic: {
    type: String,
    required: [true, 'Topic is required (e.g., React, DSA, DBMS)'],
    trim: true,
    minlength: [2, 'Topic must be at least 2 characters']
  },
  question: {
    type: String,
    required: [true, 'Interview question is required'],
    trim: true
  },
  selfScore: {
    type: Number,
    required: [true, 'Self-assessment score is required'],
    min: [1, 'Score must be between 1 and 10'],
    max: [10, 'Score must be between 1 and 10']
  },
  peerFeedback: {
    type: String,
    default: 'No peer feedback recorded',
    trim: true
  },
  goal: {
    type: String,
    required: [true, 'Improvement goal is required'],
    trim: true
  },
  attemptNumber: {
    type: Number,
    default: 1
  }
}, { timestamps: true });

module.exports = mongoose.model('Entry', entrySchema);