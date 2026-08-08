const { DynamoDBClient } = require('@aws-sdk/client-dynamodb')
const { DynamoDBDocumentClient, PutCommand } = require('@aws-sdk/lib-dynamodb')

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type,x-api-key',
}

const client = new DynamoDBClient({})
const db = DynamoDBDocumentClient.from(client)
const TABLE = process.env.TRANSACTIONS_TABLE
const API_KEY = process.env.API_KEY

exports.handler = async (event) => {
  // ── Auth ──────────────────────────────────────────────
  if (event.headers?.['x-api-key'] !== API_KEY) {
    return { statusCode: 401, headers: CORS, body: JSON.stringify({ error: 'Unauthorized' }) }
  }

  let transactions
  try {
    transactions = JSON.parse(event.body)
    if (!Array.isArray(transactions)) throw new Error()
  } catch {
    return { statusCode: 400, headers: CORS, body: JSON.stringify({ error: 'Invalid body' }) }
  }

  // ── Store each transaction ────────────────────────────
  const results = []

  for (const txn of transactions) {
    try {
      await db.send(new PutCommand({
        TableName: TABLE,
        Item: {
          txnId: String(txn.txnId),
          itemId: txn.itemId,
          itemName: txn.itemName,
          variant: txn.variant || '',
          quantitySold: txn.quantitySold,
          sellPrice: txn.sellPrice,
          costPrice: txn.costPrice,
          profit: txn.profit,
          date: txn.date,
          timestamp: txn.timestamp,
        },
      }))
      results.push({ txnId: txn.txnId, status: 'ok' })
    } catch (err) {
      results.push({ txnId: txn.txnId, status: 'error', reason: err.message })
    }
  }

  return {
    statusCode: 200,
    headers: CORS,
    body: JSON.stringify({ results }),
  }
}
