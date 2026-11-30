import { env } from "./config";
import { makeApp } from "./app";
import { db } from "./db";

const app = makeApp();
const server = app.listen(env.PORT, process.env.HOST ?? "127.0.0.1", () =>
  console.log(`VNWatch API · cổng ${env.PORT}`),
);
function shutdown() {
  server.close(() => {
    void db.$disconnect().finally(() => process.exit());
  });
}
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
