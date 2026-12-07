const express = require('express');
const pool = require('../db');
const { authMiddleware } = require('../middleware/auth');
const {
  validateReadingInput,
  isValidDateString,
  duplicateSlotMessage,
} = require('../utils/validation');

const router = express.Router();
router.use(authMiddleware);

const SLOT_ORDER_SQL = `
  CASE slot
    WHEN 'Morning (fasting)' THEN 1
    WHEN 'After breakfast' THEN 2
    WHEN 'After lunch' THEN 3
    WHEN 'After dinner' THEN 4
    ELSE 5
  END
`;

router.get('/', async (req, res, next) => {
  try {
    const { date } = req.query;
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const offset = (page - 1) * limit;

    if (date !== undefined && !isValidDateString(date)) {
      return res.status(400).json({ error: 'Invalid date filter.' });
    }

    const whereClause = date ? 'WHERE user_id = $1 AND reading_date = $2' : 'WHERE user_id = $1';
    const baseParams = date ? [req.user.id, date] : [req.user.id];

    const countResult = await pool.query(
      `SELECT COUNT(*)::int AS total FROM readings ${whereClause}`,
      baseParams
    );
    const total = countResult.rows[0].total;

    const listParams = [...baseParams, limit, offset];
    const limitIdx = baseParams.length + 1;
    const offsetIdx = baseParams.length + 2;

    const result = await pool.query(
      `SELECT id, TO_CHAR(reading_date, 'YYYY-MM-DD') AS date, slot, value, created_at, updated_at
       FROM readings
       ${whereClause}
       ORDER BY reading_date DESC, ${SLOT_ORDER_SQL} ASC
       LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      listParams
    );

    return res.json({
      readings: result.rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { date, slot, value } = req.body;
    const validation = validateReadingInput({ date, slot, value });
    if (validation.error) {
      return res.status(400).json({ error: validation.error });
    }

    const dayRows = await pool.query(
      'SELECT id, slot FROM readings WHERE user_id = $1 AND reading_date = $2',
      [req.user.id, date]
    );

    if (dayRows.rows.length >= 4) {
      return res.status(400).json({ error: 'You can add only 4 readings per day.' });
    }

    if (dayRows.rows.some((row) => row.slot === slot)) {
      return res.status(409).json({ error: duplicateSlotMessage(slot) });
    }

    const inserted = await pool.query(
      `INSERT INTO readings (user_id, reading_date, slot, value)
       VALUES ($1, $2, $3, $4)
       RETURNING id, TO_CHAR(reading_date, 'YYYY-MM-DD') AS date, slot, value, created_at, updated_at`,
      [req.user.id, date, slot, validation.parsedValue]
    );

    return res.status(201).json({ reading: inserted.rows[0] });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const readingId = parseInt(req.params.id, 10);
    if (!Number.isInteger(readingId) || readingId <= 0) {
      return res.status(400).json({ error: 'Invalid reading ID.' });
    }

    const existing = await pool.query(
      'SELECT id FROM readings WHERE id = $1 AND user_id = $2',
      [readingId, req.user.id]
    );
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Reading not found.' });
    }

    const { date, slot, value } = req.body;
    const validation = validateReadingInput({ date, slot, value });
    if (validation.error) {
      return res.status(400).json({ error: validation.error });
    }

    const dayRows = await pool.query(
      'SELECT id, slot FROM readings WHERE user_id = $1 AND reading_date = $2 AND id <> $3',
      [req.user.id, date, readingId]
    );

    if (dayRows.rows.length >= 4) {
      return res.status(400).json({ error: 'You can add only 4 readings per day.' });
    }

    if (dayRows.rows.some((row) => row.slot === slot)) {
      return res.status(409).json({ error: duplicateSlotMessage(slot) });
    }

    const updated = await pool.query(
      `UPDATE readings
       SET reading_date = $1, slot = $2, value = $3, updated_at = NOW()
       WHERE id = $4 AND user_id = $5
       RETURNING id, TO_CHAR(reading_date, 'YYYY-MM-DD') AS date, slot, value, created_at, updated_at`,
      [date, slot, validation.parsedValue, readingId, req.user.id]
    );

    return res.json({ reading: updated.rows[0] });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const readingId = parseInt(req.params.id, 10);
    if (!Number.isInteger(readingId) || readingId <= 0) {
      return res.status(400).json({ error: 'Invalid reading ID.' });
    }

    const deleted = await pool.query(
      'DELETE FROM readings WHERE id = $1 AND user_id = $2 RETURNING id',
      [readingId, req.user.id]
    );

    if (deleted.rows.length === 0) {
      return res.status(404).json({ error: 'Reading not found.' });
    }

    return res.json({ message: 'Reading deleted.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
