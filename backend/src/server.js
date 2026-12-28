import { createPool } from "./db.js";
import { createApp } from "./app.js";

function start() {
  const port = Number(process.env.PORT || 4100);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error();
  const pool = createPool();
  const server = createApp(pool).listen(port, "127.0.0.1", () =>
    console.log("Campus Care backend listening on http://127.0.0.1:" + port),
  );
  server.on("error", () => {
    console.error("Unable to start listener. Check PORT.");
    process.exitCode = 1;
    pool.end();
  });
  const stop = () => server.close(() => pool.end());
  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);
}
try {
  start();
} catch {
  console.error("Check PORT and DATABASE_URL in backend/.env.");
  process.exitCode = 1;
}
