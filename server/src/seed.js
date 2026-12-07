const bcrypt = require('bcrypt');
const pool = require('./db');
const { getTodayDateString } = require('./utils/validation');

function pad2(n) {
  return String(n).padStart(2, '0');
}

function formatDate(year, month, day) {
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

async function seed() {
  const demoUser = {
    name: 'Demo Patient',
    email: 'demo@sweety.app',
    password: 'password123',
  };

  const passwordHash = await bcrypt.hash(demoUser.password, 10);

  const userRes = await pool.query(
    `INSERT INTO users (name, email, password_hash)
     VALUES ($1, $2, $3)
     ON CONFLICT (email)
     DO UPDATE SET name = EXCLUDED.name, password_hash = EXCLUDED.password_hash
     RETURNING id, name, email`,
    [demoUser.name, demoUser.email, passwordHash]
  );

  const user = userRes.rows[0];
  await pool.query('DELETE FROM readings WHERE user_id = $1', [user.id]);

  const now = new Date();
  const todayStr = getTodayDateString(now);
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const day = now.getDate();

  const readings = [];

  // Today: 3 readings (leaves "After dinner" free to try adding a 4th reading)
  readings.push(
    { date: todayStr, slot: 'Morning (fasting)', value: 96 },
    { date: todayStr, slot: 'After breakfast', value: 138 },
    { date: todayStr, slot: 'After lunch', value: 144 }
  );

  // Earlier days in current month (if today > 1)
  if (day >= 2) {
    const yesterday = formatDate(year, month, day - 1);
    readings.push(
      { date: yesterday, slot: 'Morning (fasting)', value: 102 },
      { date: yesterday, slot: 'After breakfast', value: 146 },
      { date: yesterday, slot: 'After lunch', value: 152 },
      { date: yesterday, slot: 'After dinner', value: 134 }
    );
  }

  if (day >= 5) {
    const d5 = formatDate(year, month, day - 3);
    readings.push(
      { date: d5, slot: 'Morning (fasting)', value: 92 },
      { date: d5, slot: 'After breakfast', value: 130 },
      { date: d5, slot: 'After dinner', value: 128 }
    );
  }

  if (day >= 10) {
    const d1 = formatDate(year, month, 1);
    readings.push(
      { date: d1, slot: 'Morning (fasting)', value: 108 },
      { date: d1, slot: 'After lunch', value: 164 },
      { date: d1, slot: 'After dinner', value: 141 }
    );
  }

  // Previous calendar month readings (so the Monthly report always has data)
  const prevYear = month === 1 ? year - 1 : year;
  const prevMonth = month === 1 ? 12 : month - 1;

  const prevMonthSamples = [
    { d: 2, slot: 'Morning (fasting)', value: 105 },
    { d: 2, slot: 'After breakfast', value: 149 },
    { d: 7, slot: 'Morning (fasting)', value: 98 },
    { d: 7, slot: 'After lunch', value: 158 },
    { d: 14, slot: 'Morning (fasting)', value: 91 },
    { d: 14, slot: 'After dinner', value: 136 },
    { d: 20, slot: 'After breakfast', value: 162 },
    { d: 20, slot: 'After lunch', value: 171 },
    { d: 25, slot: 'Morning (fasting)', value: 94 },
    { d: 25, slot: 'After dinner', value: 129 },
  ];

  for (const item of prevMonthSamples) {
    readings.push({
      date: formatDate(prevYear, prevMonth, item.d),
      slot: item.slot,
      value: item.value,
    });
  }

  for (const r of readings) {
    await pool.query(
      'INSERT INTO readings (user_id, reading_date, slot, value) VALUES ($1, $2, $3, $4)',
      [user.id, r.date, r.slot, r.value]
    );
  }

  console.log(`Seeded user ${user.email} (password: ${demoUser.password}) with ${readings.length} readings.`);
}

seed()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
