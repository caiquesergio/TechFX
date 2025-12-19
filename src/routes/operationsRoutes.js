import { Router } from "express";
import { validateOperation } from "../validation/operation.js";
import { processOperation } from "../services/operationsService.js";

export const operationsRoutes = Router();

operationsRoutes.post("/operations", async (req, res) => {
  const errors = validateOperation(req.body);
  if (errors.length > 0) {
    return res.status(400).json({ errors });
  }

  try {
    const { operation, idempotent, statusCode } = await processOperation(req.body);
    return res.status(statusCode).json({ operation, idempotent });
  } catch (err) {
    console.error("Failed to persist operation", err);
    return res.status(500).json({ message: "Internal error" });
  }
});
