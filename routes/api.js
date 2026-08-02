const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const Submission = require('../models/Submission');
const {
  sendSubmissionReceived,
  sendAdminNewSubmissionAlert,
  sendDecisionEmail,
} = require('../utils/mailer');

const router = express.Router();

// ---------- Middleware: verify admin JWT ----------
function requireAdmin(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Not authorized' });
  }
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.role !== 'admin') throw new Error('Not admin');
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
}

// ---------- PUBLIC: submit a hangout request ----------
router.post('/submit', async (req, res) => {
  try {
    const { name, email, date, time, activity, place, lat, lng } = req.body;

    if (!name || !email || !date || !time) {
      return res.status(400).json({ message: 'Name, email, date, and time are required.' });
    }

    const submission = await Submission.create({
      name,
      email,
      date,
      time,
      activity,
      place,
      lat,
      lng,
    });

    // Await the emails so Vercel doesn't freeze/kill the serverless function
    // before nodemailer finishes sending (fire-and-forget breaks on Vercel).
    try {
      await sendSubmissionReceived(submission);
    } catch (e) {
      console.error('Email to submitter failed:', e.message);
    }

    try {
      await sendAdminNewSubmissionAlert(submission);
    } catch (e) {
      console.error('Email to admin failed:', e.message);
    }

    res.status(201).json({ message: 'Submitted!', submission });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Something went wrong submitting your request.' });
  }
});

// ---------- ADMIN LOGIN ----------
router.post('/admin/login', async (req, res) => {
  const { email, password } = req.body;

  if (email !== process.env.ADMIN_EMAIL) {
    return res.status(401).json({ message: 'Invalid credentials' });
  }

  // Admin password is compared directly against .env for simplicity.
  // For extra security, you can hash it and use bcrypt.compare instead.
  if (password !== process.env.ADMIN_PASSWORD) {
    return res.status(401).json({ message: 'Invalid credentials' });
  }

  const token = jwt.sign({ role: 'admin', email }, process.env.JWT_SECRET, {
    expiresIn: '2d',
  });

  res.json({ token });
});

// ---------- ADMIN: list all submissions ----------
router.get('/admin/submissions', requireAdmin, async (req, res) => {
  const submissions = await Submission.find().sort({ createdAt: -1 });
  res.json(submissions);
});

// ---------- ADMIN: accept or decline a submission ----------
router.patch('/admin/submissions/:id', requireAdmin, async (req, res) => {
  try {
    const { status, message } = req.body;

    if (!['accepted', 'declined'].includes(status)) {
      return res.status(400).json({ message: 'Status must be accepted or declined.' });
    }

    const submission = await Submission.findByIdAndUpdate(
      req.params.id,
      { status, responseMessage: message || '' },
      { new: true }
    );

    if (!submission) {
      return res.status(404).json({ message: 'Submission not found.' });
    }

    // Notify the person who submitted
    try {
      await sendDecisionEmail(submission);
    } catch (e) {
      console.error('Decision email failed:', e.message);
    }

    res.json(submission);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to update submission.' });
  }
});

module.exports = router;