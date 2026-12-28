import { createPool } from "./db.js";
import { loadMigrations, migrate } from "./migrations.js";

async function run() {
  const files = await loadMigrations();
  const pool = createPool();
  try {
    const client = await pool.connect();
    try {
      const applied = await migrate(client, files);
      console.log(
        applied.length ? "Applied " + applied.join(", ") : "Schema up to date",
      );
    } finally {
      client.release();
    }
  } finally {
    await pool.end();
  }
}
run().catch((error) => {
  console.error(
    error.message === "Migration history mismatch"
      ? error.message
      : "Migration failed. Check backend/.env, database access and migration files.",
    error.code || "",
  );
  process.exitCode = 1;
});
