import { VALID_CURRENCIES } from "../config.js";

export function validateOperation(body) {
  const errors = [];
  if (!body || typeof body !== "object") {
    return ["Body must be a JSON object"];
  }
  if (!body.external_id || typeof body.external_id !== "string" || body.external_id.trim() === "") {
    errors.push("external_id is required and must be a non-empty string");
  }
  if (typeof body.amount !== "number" || Number.isNaN(body.amount) || !Number.isFinite(body.amount)) {
    errors.push("amount is required and must be a finite number");
  } else if (body.amount <= 0) {
    errors.push("amount must be greater than zero");
  }
  const currency = typeof body.currency === "string" ? body.currency.toUpperCase() : body.currency;
  if (!currency || !VALID_CURRENCIES.includes(currency)) {
    errors.push(`currency is required and must be one of ${VALID_CURRENCIES.join(", ")}`);
  }
  return errors;
}
