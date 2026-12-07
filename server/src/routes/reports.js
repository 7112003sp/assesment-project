const express = require('express');
const pool = require('../db');
const { authMiddleware } = require('../middleware/auth');
const { getTodayDateString, isValidDateString } = require('../utils/validation');
const { getReportRanges, buildReports } = require('../utils/reports');

const router = express.Router();
router.use(authMiddleware);

router.get('/', async (req, res, next) => {
  try {
    const selectedDate = req.query.date || getTodayDateString();
    if (!isValidDateString(selectedDate)) {
      return res.status(400).json({ error: 'Please select a valid date.' });
    }

    const ranges = getReportRanges(selectedDate);

    const result = await pool.query(
      `SELECT id, TO_CHAR(reading_date, 'YYYY-MM-DD') AS date, slot, value
       FROM readings
       WHERE user_id = $1
         AND reading_date >= $2
         AND reading_date <= $3
       ORDER BY reading_date ASC, id ASC`,
      [req.user.id, ranges.monthly.start, ranges.daily.end]
    );

    const report = buildReports(result.rows, selectedDate);
    return res.json(report);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
