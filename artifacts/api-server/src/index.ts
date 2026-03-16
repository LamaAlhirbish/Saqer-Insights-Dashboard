import app from "./app";
import { ensureViews } from "./db-init";
import { startSlaNotificationJob } from "./sla-notifications";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

ensureViews().then(() => {
  app.listen(port, () => {
    console.log(`Server listening on port ${port}`);
    startSlaNotificationJob();
  });
});
