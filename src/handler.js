import serverlessExpress from "@vendia/serverless-express";
import { createApp } from "./app.js";

// Lambda handler: reuse same Express app definition.
const app = createApp();
export const lambdaHandler = serverlessExpress({ app });
