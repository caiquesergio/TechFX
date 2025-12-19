import { createIfNotExists, findByExternalId } from "../repositories/operationsRepository.js";

export async function processOperation(payload) {
  const operation = {
    external_id: payload.external_id,
    amount: payload.amount,
    currency: payload.currency.toUpperCase(),
    status: "processed",
    processed_at: new Date().toISOString(),
  };

  try {
    await createIfNotExists(operation);
    return { operation, idempotent: false, statusCode: 201 };
  } catch (err) {
    if (err.name === "ConditionalCheckFailedException") {
      const existing = await findByExternalId(payload.external_id);
      return { operation: existing, idempotent: true, statusCode: 200 };
    }
    throw err;
  }
}
