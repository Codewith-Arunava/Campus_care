import { readFile, readdir } from "node:fs/promises";
import { createHash } from "node:crypto";

export async function loadMigrations() {
  const dir = new URL("../migrations/", import.meta.url);
  const names = (await readdir(dir)).filter((n) => n.endsWith(".sql")).sort();
  if (!names.length || names.some((n) => !/^\d{3}_[a-z0-9_]+\.sql$/.test(n)))
    throw Error("Invalid migration filenames");
  return Promise.all(
    names.map(async (name) => ({
      name,
      sql: (await readFile(new URL(name, dir), "utf8")).replace(/\r\n/g, "\n"),
    })),
  );
}

// One dedicated connection and one transaction for the whole batch.
export async function migrate(client, files) {
  const plan = files.map(({ name, sql }) => ({
    name,
    sql,
    digest: createHash("sha256").update(sql).digest("hex"),
  }));
  await client.query("BEGIN");
  try {
    await client.query("SELECT pg_advisory_xact_lock(40871254)");
    await client.query("CREATE SCHEMA IF NOT EXISTS campus_care");
    await client.query("SET LOCAL search_path TO campus_care");
    await client.query(
      "CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, digest text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now())",
    );
    const { rows } = await client.query(
      "SELECT name, digest FROM schema_migrations ORDER BY name",
    );
    if (
      rows.some(
        (r, i) => r.name !== plan[i]?.name || r.digest !== plan[i]?.digest,
      )
    )
      throw Error("Migration history mismatch");
    const pending = plan.slice(rows.length);
    for (const file of pending) {
      await client.query(file.sql);
      await client.query(
        "INSERT INTO schema_migrations(name,digest) VALUES ($1,$2)",
        [file.name, file.digest],
      );
    }
    await client.query("COMMIT");
    return pending.map((f) => f.name);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  }
}
