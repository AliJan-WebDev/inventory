const { DynamoDBClient } = require('@aws-sdk/client-dynamodb')
const { DynamoDBDocumentClient, QueryCommand } = require('@aws-sdk/lib-dynamodb')

const client = new DynamoDBClient({})
const db = DynamoDBDocumentClient.from(client)
const TABLE = process.env.TRANSACTIONS_TABLE
const API_KEY = process.env.API_KEY

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type,x-api-key',
}

exports.handler = async (event) => {
  if (event.headers?.['x-api-key'] !== API_KEY) {
    return { statusCode: 401, headers: CORS, body: JSON.stringify({ error: 'Unauthorized' }) }
  }

  const itemId = event.queryStringParameters?.itemId
  if (!itemId) {
    return { statusCode: 400, headers: CORS, body: JSON.stringify({ error: 'itemId is required' }) }
  }

  const result = await db.send(new QueryCommand({
    TableName: TABLE,
    IndexName: 'itemId-index',
    KeyConditionExpression: 'itemId = :itemId',
    ExpressionAttributeValues: { ':itemId': itemId },
    ScanIndexForward: false, // newest first
  }))

  const transactions = result.Items
  const totalQuantitySold = transactions.reduce((sum, t) => sum + t.quantitySold, 0)
  const totalProfit = transactions.reduce((sum, t) => sum + t.profit, 0)

  return {
    statusCode: 200,
    headers: CORS,
    body: JSON.stringify({ transactions, totalQuantitySold, totalProfit }),
  }
}
