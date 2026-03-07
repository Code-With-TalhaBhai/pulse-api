require('dotenv').config();
const { getDb } = require('./src/lib/db');

(async () => {
  const sql = getDb();
  const r = await sql`SELECT 1 as one`;
  console.log(r);
  process.exit(0);
})();