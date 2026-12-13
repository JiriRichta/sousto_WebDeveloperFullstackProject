import pg from 'pg';

// Pool si údaje o připojení přečte sám z proměnných prostředí
// PGHOST, PGPORT, PGUSER, PGPASSWORD a PGDATABASE (viz .env.example).
const pool = new pg.Pool();

export default pool;
