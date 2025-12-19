import express from "express";
import { operationsRoutes } from "./routes/operationsRoutes.js";
import { PORT } from "./config.js";

export function createApp() {
  const app = express();
  app.use(express.json());
  app.use(operationsRoutes);
  return app;
}

if (!process.env.AWS_LAMBDA_FUNCTION_NAME && process.env.IS_LOCAL !== "false") {
  const app = createApp();
  app.listen(PORT, () => {
    console.log(`Operations API listening on port ${PORT}`);
  });
}
