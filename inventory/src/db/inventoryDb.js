import { db } from './db'
import { v4 as uuidv4 } from 'uuid'

// ── Inventory ──────────────────────────────────────────

export async function getAllItems() {
  const all = await db.inventory.toArray()
  return all.filter(item => !item.deleted)
}

export async function restoreItemsFromCloud(cloudItems) {
  const localItems = await db.inventory.toArray()
  const localMap = {}
  localItems.forEach(item => { localMap[item.itemId] = item })

  let restored = 0
  let skipped = 0

  for (const cloudItem of cloudItems) {
    const local = localMap[cloudItem.itemId]

    if (!local) {
      // item doesn't exist locally — insert it
      await db.inventory.put({
        ...cloudItem,
        syncStatus: 'SYNCED',
        deleted: false,
      })
      restored++
    } else if (cloudItem.updatedAt > local.updatedAt) {
      // cloud version is newer — update local
      await db.inventory.update(cloudItem.itemId, {
        ...cloudItem,
        syncStatus: 'SYNCED',
        deleted: false,
      })
      restored++
    } else {
      skipped++
    }
  }

  return { restored, skipped }
}

export async function addItem({ name, variant, costPrice, sellPrice, quantity, unit, lowStockThreshold }) {
  const item = {
    itemId: uuidv4(),
    name,
    variant,
    costPrice: Number(costPrice),
    sellPrice: Number(sellPrice),
    quantity: Number(quantity),
    unit: unit || 'pieces',
    lowStockThreshold: Number(lowStockThreshold) || 5,
    updatedAt: Date.now(),
    syncStatus: 'PENDING',
    deleted: false,
  }
  await db.inventory.add(item)
  return item
}

export async function updateItem(itemId, changes) {
  await db.inventory.update(itemId, {
    ...changes,
    updatedAt: Date.now(),
    syncStatus: 'PENDING',
  })
}

export async function restockItem(itemId, addQuantity) {
  const item = await db.inventory.get(itemId)
  if (!item) throw new Error('Item not found')
  await db.inventory.update(itemId, {
    quantity: item.quantity + Number(addQuantity),
    updatedAt: Date.now(),
    syncStatus: 'PENDING',
  })
}

// soft delete — marks for removal on next sync, then deletes locally after sync
export async function deleteItem(itemId) {
  await db.inventory.update(itemId, {
    deleted: true,
    updatedAt: Date.now(),
    syncStatus: 'PENDING',
  })
}

export async function getPendingInventory() {
  return db.inventory.where('syncStatus').equals('PENDING').toArray()
}

export async function markInventorySynced(itemIds) {
  // fully remove soft-deleted items after sync
  const deletedItems = await db.inventory
    .where('itemId').anyOf(itemIds)
    .filter(item => item.deleted === true)
    .toArray()

  const deletedIds = deletedItems.map(i => i.itemId)
  if (deletedIds.length > 0) {
    await db.inventory.where('itemId').anyOf(deletedIds).delete()
  }

  // mark the rest as SYNCED
  await db.inventory
    .where('itemId').anyOf(itemIds.filter(id => !deletedIds.includes(id)))
    .modify({ syncStatus: 'SYNCED' })
}

// ── Sell ───────────────────────────────────────────────

// cartItems = [{ itemId, quantitySold }, ...]
export async function sellMultipleItems(cartItems) {
  const now = new Date()
  const date = now.toISOString().slice(0, 10)
  const timestamp = Date.now()

  // fetch all items first and validate before touching the DB
  const itemsWithData = await Promise.all(
    cartItems.map(async ({ itemId, quantitySold }) => {
      const item = await db.inventory.get(itemId)
      if (!item) throw new Error(`Item not found: ${itemId}`)
      if (item.quantity < quantitySold)
        throw new Error(`Not enough stock for ${item.name}`)
      return { item, quantitySold }
    })
  )

  await db.transaction('rw', db.inventory, db.transactions, async () => {
    for (const { item, quantitySold } of itemsWithData) {
      const profit = (item.sellPrice - item.costPrice) * quantitySold

      await db.inventory.update(item.itemId, {
        quantity: item.quantity - quantitySold,
        updatedAt: timestamp,
        syncStatus: 'PENDING',
      })

      await db.transactions.add({
        itemId: item.itemId,
        itemName: item.name,
        variant: item.variant,
        quantitySold: Number(quantitySold),
        sellPrice: item.sellPrice,
        costPrice: item.costPrice,
        profit,
        date,
        timestamp,
        syncStatus: 'PENDING',
      })
    }
  })
}

// ── Transactions ───────────────────────────────────────

export async function getAllTransactions() {
  return db.transactions.toArray()
}

export async function getRecentTransactions(limit = 10) {
  const all = await db.transactions.toArray()
  return all.sort((a, b) => b.timestamp - a.timestamp).slice(0, limit)
}

export async function getPendingTransactions() {
  return db.transactions.where('syncStatus').equals('PENDING').toArray()
}

export async function getTotalProfit() {
  const all = await db.transactions.toArray()
  return all.reduce((sum, txn) => sum + txn.profit, 0)
}

export async function markTransactionsSynced(txnIds) {
  await db.transactions
    .where('txnId').anyOf(txnIds)
    .modify({ syncStatus: 'SYNCED' })
}
