const { Pool } = require('pg');
const dotenv = require('dotenv');

dotenv.config();

const isTest = process.env.NODE_ENV === 'test';
const connectionString = isTest
  ? process.env.TEST_DATABASE_URL || 'postgresql://localhost:5432/sweety_test'
  : process.env.DATABASE_URL || 'postgresql://localhost:5432/sweety';

const pool = new Pool({
  connectionString,
});

module.exports = pool;
