const { DynamoDBClient } = require('@aws-sdk/client-dynamodb')
const { DynamoDBDocumentClient, ScanCommand } = require('@aws-sdk/lib-dynamodb')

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

  const result = await db.send(new ScanCommand({ TableName: TABLE }))

  const transactions = result.Items.sort((a, b) => b.timestamp - a.timestamp)
  const totalProfit = transactions.reduce((sum, t) => sum + t.profit, 0)

  return {
    statusCode: 200,
    headers: CORS,
    body: JSON.stringify({ transactions, totalProfit }),
  }
}
