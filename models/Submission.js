const mongoose = require('mongoose');

const submissionSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    date: { type: String, required: true }, // stored as YYYY-MM-DD
    time: { type: String, required: true }, // stored as HH:MM
    activity: { type: String, default: 'Surprise me!' },
    place: { type: String, default: '' },
    lat: { type: Number },
    lng: { type: Number },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'declined'],
      default: 'pending',
    },
    responseMessage: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Submission', submissionSchema);
