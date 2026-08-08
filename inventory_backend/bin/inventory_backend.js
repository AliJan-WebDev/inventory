#!/usr/bin/env node

const cdk = require('aws-cdk-lib/core')
const { InventoryBackendStack } = require('../lib/inventory_backend-stack')

const app = new cdk.App()

new InventoryBackendStack(app, 'InventoryBackendStack', {
  // Set a strong unique secret per customer before deploying
  apiKey: process.env.API_KEY || 'change-this-before-deploy',

  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    region: process.env.CDK_DEFAULT_REGION,
  },
})
