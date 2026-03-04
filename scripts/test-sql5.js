const { neon } = require('@neondatabase/serverless');
const sql = neon('postgres://user:pass@localhost/db');

console.log('sql string result', sql('SELECT 1'));
console.log('sql string with params', sql('SELECT $1', [42]));
