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

  const date = event.queryStringParameters?.date
  if (!date) {
    return { statusCode: 400, headers: CORS, body: JSON.stringify({ error: 'date is required' }) }
  }

  const result = await db.send(new QueryCommand({
    TableName: TABLE,
    IndexName: 'date-index',
    KeyConditionExpression: '#d = :date',
    ExpressionAttributeNames: { '#d': 'date' },
    ExpressionAttributeValues: { ':date': date },
    ScanIndexForward: false,
  }))

  const transactions = result.Items
  const totalProfit = transactions.reduce((sum, t) => sum + t.profit, 0)

  return {
    statusCode: 200,
    headers: CORS,
    body: JSON.stringify({ transactions, totalProfit }),
  }
}
