require('dotenv').config();
const { getDb } = require('./src/lib/db');
(async function(){
  try {
    const sql = getDb();
    const result = await sql`SELECT 1 as one`;
    console.log('DB test result', result);
  } catch (err) {
    console.error('DB error', err);
  }
})();