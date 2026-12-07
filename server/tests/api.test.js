const request = require('supertest');
const app = require('../src/app');
const pool = require('../src/db');

describe('Sweety API integration tests', () => {
  let tokenA;
  let tokenB;

  beforeEach(async () => {
    await pool.query('TRUNCATE readings, users RESTART IDENTITY CASCADE');

    const resA = await request(app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'password123',
    });
    tokenA = resA.body.token;

    const resB = await request(app).post('/api/auth/register').send({
      name: 'Bob',
      email: 'bob@example.com',
      password: 'password123',
    });
    tokenB = resB.body.token;
  });

  afterAll(async () => {
    await pool.end();
  });

  test('hashes password in DB and supports login', async () => {
    const dbUser = await pool.query('SELECT password_hash FROM users WHERE email = $1', [
      'alice@example.com',
    ]);
    expect(dbUser.rows[0].password_hash).not.toBe('password123');
    expect(dbUser.rows[0].password_hash.startsWith('$2')).toBe(true);

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'password123',
    });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.token).toBeTruthy();

    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'wrong',
    });
    expect(badLogin.status).toBe(401);
  });

  test('enforces user isolation so users only see and modify their own readings', async () => {
    const createRes = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ date: '2026-10-15', slot: 'Morning (fasting)', value: 98 });

    expect(createRes.status).toBe(201);
    const readingId = createRes.body.reading.id;

    // Bob sees 0 readings
    const bobList = await request(app)
      .get('/api/readings')
      .set('Authorization', `Bearer ${tokenB}`);
    expect(bobList.status).toBe(200);
    expect(bobList.body.readings).toHaveLength(0);

    // Bob cannot edit or delete Alice's reading
    const bobEdit = await request(app)
      .put(`/api/readings/${readingId}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ date: '2026-10-15', slot: 'Morning (fasting)', value: 110 });
    expect(bobEdit.status).toBe(404);

    const bobDelete = await request(app)
      .delete(`/api/readings/${readingId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(bobDelete.status).toBe(404);
  });

  test('enforces duplicate slot and max 4 readings per day rules', async () => {
    const date = '2026-10-10';
    const slots = [
      'Morning (fasting)',
      'After breakfast',
      'After lunch',
      'After dinner',
    ];

    // Add first reading and try duplicate slot
    await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ date, slot: 'After lunch', value: 140 })
      .expect(201);

    const dupRes = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ date, slot: 'After lunch', value: 150 });
    expect(dupRes.status).toBe(409);
    expect(dupRes.body.error).toBe('You already have an After lunch reading for this date.');

    // Fill remaining 3 slots
    for (const slot of slots.filter((s) => s !== 'After lunch')) {
      await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ date, slot, value: 125 })
        .expect(201);
    }

    // 5th reading on the same date fails with max-4 message
    const fifthRes = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ date, slot: 'Morning (fasting)', value: 100 });
    expect(fifthRes.status).toBe(400);
    expect(fifthRes.body.error).toBe('You can add only 4 readings per day.');
  });

  test('supports CRUD and returns accurate daily, month-to-date, and monthly reports', async () => {
    await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ date: '2026-09-18', slot: 'Morning (fasting)', value: 110 })
      .expect(201);

    await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ date: '2026-10-05', slot: 'After breakfast', value: 150 })
      .expect(201);

    const todayReading = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ date: '2026-10-15', slot: 'After lunch', value: 140 })
      .expect(201);

    // Edit reading value from 140 -> 141
    const id = todayReading.body.reading.id;
    await request(app)
      .put(`/api/readings/${id}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ date: '2026-10-15', slot: 'After lunch', value: 141 })
      .expect(200);

    const reportRes = await request(app)
      .get('/api/reports?date=2026-10-15')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);

    expect(reportRes.body.daily).toMatchObject({
      label: '15 Oct 2026',
      count: 1,
      highest: 141,
      lowest: 141,
      average: 141,
    });
    expect(reportRes.body.daily.readings).toHaveLength(1);
    expect(reportRes.body.monthToDate).toEqual({
      label: '1 Oct – 15 Oct 2026',
      count: 2,
      highest: 150,
      lowest: 141,
      average: 145.5,
    });
    expect(reportRes.body.monthly).toEqual({
      label: '1 Sep – 30 Sep 2026',
      count: 1,
      highest: 110,
      lowest: 110,
      average: 110,
    });

    // Delete reading
    await request(app)
      .delete(`/api/readings/${id}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
  });
});
