const { Stack, RemovalPolicy } = require('aws-cdk-lib/core')
const dynamodb = require('aws-cdk-lib/aws-dynamodb')
const lambda = require('aws-cdk-lib/aws-lambda')
const apigateway = require('aws-cdk-lib/aws-apigateway')

class InventoryBackendStack extends Stack {
  constructor(scope, id, props) {
    super(scope, id, props)

    // ── DynamoDB Tables ────────────────────────────────────────────

    const inventoryTable = new dynamodb.Table(this, 'InventoryTable', {
      tableName: 'Inventory',
      partitionKey: { name: 'itemId', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: RemovalPolicy.RETAIN,
    })

    const transactionsTable = new dynamodb.Table(this, 'TransactionsTable', {
      tableName: 'Transactions',
      partitionKey: { name: 'txnId', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: RemovalPolicy.RETAIN,
    })

    transactionsTable.addGlobalSecondaryIndex({
      indexName: 'itemId-index',
      partitionKey: { name: 'itemId', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'timestamp', type: dynamodb.AttributeType.NUMBER },
    })

    transactionsTable.addGlobalSecondaryIndex({
      indexName: 'date-index',
      partitionKey: { name: 'date', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'timestamp', type: dynamodb.AttributeType.NUMBER },
    })

    // ── Helper to create a Lambda ──────────────────────────────────

    const makeLambda = (id, handler, env) => new lambda.Function(this, id, {
      functionName: handler.replace('.handler', ''),
      runtime: lambda.Runtime.NODEJS_22_X,
      handler,
      code: lambda.Code.fromAsset('lambdas'),
      environment: { API_KEY: props.apiKey, ...env },
    })

    // ── Lambda Functions ───────────────────────────────────────────

    const syncInventoryFn      = makeLambda('SyncInventoryFn',      'syncInventory.handler',      { INVENTORY_TABLE: inventoryTable.tableName })
    const syncTransactionsFn   = makeLambda('SyncTransactionsFn',   'syncTransactions.handler',   { TRANSACTIONS_TABLE: transactionsTable.tableName })
    const getInventoryFn       = makeLambda('GetInventoryFn',       'getInventory.handler',       { INVENTORY_TABLE: inventoryTable.tableName })
    const getItemTxnsFn        = makeLambda('GetItemTxnsFn',        'getItemTransactions.handler', { TRANSACTIONS_TABLE: transactionsTable.tableName })
    const getDateTxnsFn        = makeLambda('GetDateTxnsFn',        'getDateTransactions.handler', { TRANSACTIONS_TABLE: transactionsTable.tableName })
    const getOverallStatsFn    = makeLambda('GetOverallStatsFn',    'getOverallStats.handler',    { TRANSACTIONS_TABLE: transactionsTable.tableName })

    // ── IAM: minimum permissions ───────────────────────────────────

    inventoryTable.grant(syncInventoryFn,  'dynamodb:PutItem', 'dynamodb:DeleteItem', 'dynamodb:GetItem')
    inventoryTable.grant(getInventoryFn,   'dynamodb:Scan')

    transactionsTable.grant(syncTransactionsFn, 'dynamodb:PutItem')
    transactionsTable.grant(getItemTxnsFn,      'dynamodb:Query')
    transactionsTable.grant(getDateTxnsFn,      'dynamodb:Query')
    transactionsTable.grant(getOverallStatsFn,  'dynamodb:Scan')

    // ── API Gateway ────────────────────────────────────────────────

    const api = new apigateway.RestApi(this, 'InventoryApi', {
      restApiName: 'inventory-api',
      defaultCorsPreflightOptions: {
        allowOrigins: apigateway.Cors.ALL_ORIGINS,
        allowMethods: ['GET', 'POST', 'OPTIONS'],
        allowHeaders: ['Content-Type', 'x-api-key'],
      },
    })

    const fn = handler => new apigateway.LambdaIntegration(handler)

    // POST /sync/inventory
    // POST /sync/transactions
    const sync = api.root.addResource('sync')
    sync.addResource('inventory').addMethod('POST', fn(syncInventoryFn))
    sync.addResource('transactions').addMethod('POST', fn(syncTransactionsFn))

    // GET /inventory
    api.root.addResource('inventory').addMethod('GET', fn(getInventoryFn))

    // GET /reports/item?itemId=xxx
    // GET /reports/date?date=2026-05-26
    // GET /reports/overall
    const reports = api.root.addResource('reports')
    reports.addResource('item').addMethod('GET', fn(getItemTxnsFn))
    reports.addResource('date').addMethod('GET', fn(getDateTxnsFn))
    reports.addResource('overall').addMethod('GET', fn(getOverallStatsFn))
  }
}

module.exports = { InventoryBackendStack }
