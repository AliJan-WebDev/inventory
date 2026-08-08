import { API_URL, API_KEY } from '../config'
import {
  getPendingInventory,
  markInventorySynced,
  getPendingTransactions,
  markTransactionsSynced,
} from '../db/inventoryDb'

const headers = {
  'Content-Type': 'application/json',
  'x-api-key': API_KEY,
}

async function syncInventory() {
  const items = await getPendingInventory()
  if (items.length === 0) return []

  const res = await fetch(`${API_URL}/sync/inventory`, {
    method: 'POST',
    headers,
    body: JSON.stringify(items),
  })

  if (!res.ok) throw new Error(`Inventory sync failed: ${res.status}`)

  const { results } = await res.json()

  const syncedIds = results
    .filter(r => r.status === 'ok')
    .map(r => r.itemId)

  await markInventorySynced(syncedIds)
  return results
}

async function syncTransactions() {
  const transactions = await getPendingTransactions()
  if (transactions.length === 0) return []

  const res = await fetch(`${API_URL}/sync/transactions`, {
    method: 'POST',
    headers,
    body: JSON.stringify(transactions),
  })

  if (!res.ok) throw new Error(`Transactions sync failed: ${res.status}`)

  const { results } = await res.json()

  const syncedIds = results
    .filter(r => r.status === 'ok')
    .map(r => r.txnId)

  await markTransactionsSynced(syncedIds)
  return results
}

export async function syncAll() {
  if (!navigator.onLine) throw new Error('No internet connection')

  const [inventoryResults, transactionResults] = await Promise.all([
    syncInventory(),
    syncTransactions(),
  ])

  const totalSynced = inventoryResults.filter(r => r.status === 'ok').length
    + transactionResults.filter(r => r.status === 'ok').length

  const totalFailed = inventoryResults.filter(r => r.status === 'error').length
    + transactionResults.filter(r => r.status === 'error').length

  return { totalSynced, totalFailed }
}
