const { DynamoDBClient } = require('@aws-sdk/client-dynamodb')
const { DynamoDBDocumentClient, ScanCommand } = require('@aws-sdk/lib-dynamodb')

const client = new DynamoDBClient({})
const db = DynamoDBDocumentClient.from(client)
const TABLE = process.env.INVENTORY_TABLE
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

  return {
    statusCode: 200,
    headers: CORS,
    body: JSON.stringify({ items: result.Items }),
  }
}
