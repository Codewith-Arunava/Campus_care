import pg from "pg";

export function createPool(url = process.env.DATABASE_URL) {
  if (!url || !/^postgres(ql)?:\/\//.test(url))
    throw Error("Set DATABASE_URL in backend/.env");
  const parsed = new URL(url);
  if (!parsed.hostname || parsed.pathname.length < 2)
    throw Error("Specify database host and name");
  const pool = new pg.Pool({
    connectionString: url,
    max: 5,
    connectionTimeoutMillis: 3000,
    idleTimeoutMillis: 10000,
    statement_timeout: 10000,
  });
  pool.on("error", () => console.error("Idle database connection failed"));
  return pool;
}
