import { PutCommand, GetCommand } from "@aws-sdk/lib-dynamodb";
import { ddb } from "../db.js";
import { TABLE_NAME } from "../config.js";

export async function createIfNotExists(operation) {
  await ddb.send(
    new PutCommand({
      TableName: TABLE_NAME,
      Item: operation,
      ConditionExpression: "attribute_not_exists(external_id)",
    })
  );
  return operation;
}

export async function findByExternalId(external_id) {
  const result = await ddb.send(
    new GetCommand({ TableName: TABLE_NAME, Key: { external_id } })
  );
  return result.Item || null;
}
