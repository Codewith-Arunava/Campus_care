import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { PGlite } from "@electric-sql/pglite";
import { createApp } from "../src/app.js";
import { loadMigrations, migrate } from "../src/migrations.js";
import { createPool } from "../src/db.js";

async function serve(t, db) {
  const server = createApp(db).listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise((resolve) => server.close(resolve)));
  return (path, method = "GET") =>
    fetch("http://127.0.0.1:" + server.address().port + path, { method });
}

test("health, sanitized failure, and no complaint APIs", async (t) => {
  const get = await serve(t, {
    query: async () => {
      throw Error("private connection information");
    },
  });
  assert.deepEqual(await (await get("/health")).json(), { status: "ok" });
  const failure = await get("/health/db");
  assert.equal(failure.status, 503);
  assert.deepEqual(await failure.json(), { status: "unavailable" });
  for (const path of [
    "/complaints",
    "/api/complaints",
    "/users",
    "/.env",
    "/attachments",
  ]) {
    for (const method of ["GET", "POST"])
      assert.equal((await get(path, method)).status, 404);
  }
  assert.throws(() => createPool(""));
  assert.throws(() => createPool("postgresql://localhost/"));
});

test("fresh embedded PostgreSQL, migrations and ticket lifecycle", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  const get = await serve(t, db);
  assert.equal((await get("/health/db")).status, 200);
  // PGlite exposes its multi-statement protocol as exec instead of query.
  const client = {
    query: (sql, params) =>
      sql.includes(";") ? db.exec(sql) : db.query(sql, params),
  };
  const files = await loadMigrations();
  assert.deepEqual(
    await migrate(client, files),
    files.map((f) => f.name),
  );
  assert.deepEqual(await migrate(client, files), []);
  await assert.rejects(
    migrate(client, [{ ...files[0], sql: "SELECT 1" }]),
    /mismatch/,
  );
  await assert.rejects(
    migrate(client, [
      ...files,
      {
        name: "999_invalid.sql",
        sql: "INSERT INTO departments(name) VALUES ('Temp'); SELECT 1/0;",
      },
    ]),
    /division by zero/,
  );
  await db.exec("SET search_path TO campus_care");
  const rows = async (sql) => (await db.query(sql)).rows;
  assert.equal((await rows("SELECT name FROM departments")).length, 4);
  await db.exec(`
  INSERT INTO users(email,display_name,role) VALUES
  ('a@example.invalid','A','Student'), ('b@example.invalid','B','Administration');
  INSERT INTO users(email,display_name,role,department_id) VALUES ('c@example.invalid','C','Department staff',1);
  INSERT INTO complaints(student_id,category,location,description) VALUES (1,'Furniture','Library','Split bench');
  INSERT INTO attachments(complaint_id,uploaded_by,storage_key,mime_type,size_bytes) VALUES (1,1,'test-key','image/jpeg',200);
  INSERT INTO assignments(complaint_id,department_id,assigned_by) VALUES(1,2,2);
 `);
  const rejects = (sql, code) => assert.rejects(db.query(sql), { code });
  await rejects(
    "INSERT INTO users(email,display_name,role) VALUES('d@example.invalid','D','Department staff')",
    "23514",
  );
  await rejects(
    "INSERT INTO assignments(complaint_id,department_id,assigned_by) VALUES(1,1,2)",
    "23505",
  );
  await rejects("UPDATE attachments SET size_bytes=5242881", "23514");
  await rejects(
    "INSERT INTO status_history(complaint_id,actor_id,status,note) VALUES (1,1,'Unknown','Invalid')",
    "22P02",
  );
  await rejects(
    "INSERT INTO feedback(complaint_id,student_id,rating) VALUES(1,2,5)",
    "23503",
  );
  await rejects(
    "INSERT INTO feedback(complaint_id,student_id,rating) VALUES(1,1,6)",
    "23514",
  );
  await db.exec(`UPDATE assignments SET ended_at=now();
 INSERT INTO assignments(complaint_id,department_id,assigned_by) VALUES(1,1,2);`);
  for (const [actor, status] of [
    [1, "Submitted"],
    [2, "Assigned"],
    [3, "In progress"],
    [3, "Resolved"],
    [1, "Reopened"],
    [3, "Resolved"],
    [1, "Closed"],
  ]) {
    await db.query(
      "INSERT INTO status_history(complaint_id,actor_id,status,note) VALUES (1,$1,$2,$3)",
      [actor, status, "Sample note"],
    );
    const [summary] = await rows("SELECT * FROM ticket_summary");
    assert.equal(summary.ticket_number, "CC-1");
    assert.equal(Number(summary.department_id), 1);
    assert.equal(summary.status, status);
  }
  await db.exec(`INSERT INTO notifications(recipient_id,event_id) VALUES(1,4);
 UPDATE notifications SET read_at=now();
 INSERT INTO feedback(complaint_id,student_id,rating) VALUES(1,1,5);`);
  assert.equal(
    (await rows("SELECT * FROM notifications WHERE read_at IS NULL")).length,
    0,
  );
  assert.equal((await rows("SELECT * FROM status_history")).length, 7);
});
