const { DynamoDBClient } = require('@aws-sdk/client-dynamodb')
const { DynamoDBDocumentClient, PutCommand, DeleteCommand } = require('@aws-sdk/lib-dynamodb')

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type,x-api-key',
}

const client = new DynamoDBClient({})
const db = DynamoDBDocumentClient.from(client)
const TABLE = process.env.INVENTORY_TABLE
const API_KEY = process.env.API_KEY

exports.handler = async (event) => {
  // ── Auth ──────────────────────────────────────────────
  if (event.headers?.['x-api-key'] !== API_KEY) {
    return { statusCode: 401, headers: CORS, body: JSON.stringify({ error: 'Unauthorized' }) }
  }

  let items
  try {
    items = JSON.parse(event.body)
    if (!Array.isArray(items)) throw new Error()
  } catch {
    return { statusCode: 400, headers: CORS, body: JSON.stringify({ error: 'Invalid body' }) }
  }

  // ── Process each item ─────────────────────────────────
  const results = []

  for (const item of items) {
    try {
      if (item.deleted) {
        // Remove from DynamoDB
        await db.send(new DeleteCommand({
          TableName: TABLE,
          Key: { itemId: item.itemId },
        }))
      } else {
        // Add or update
        await db.send(new PutCommand({
          TableName: TABLE,
          Item: {
            itemId: item.itemId,
            name: item.name,
            variant: item.variant || '',
            costPrice: item.costPrice,
            sellPrice: item.sellPrice,
            quantity: item.quantity,
            updatedAt: item.updatedAt,
          },
        }))
      }
      results.push({ itemId: item.itemId, status: 'ok' })
    } catch (err) {
      results.push({ itemId: item.itemId, status: 'error', reason: err.message })
    }
  }

  return {
    statusCode: 200,
    headers: CORS,
    body: JSON.stringify({ results }),
  }
}
