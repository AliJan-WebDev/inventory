import Dexie from 'dexie'

export const db = new Dexie('InventoryDB')

db.version(1).stores({
  inventory: 'itemId, name, variant, updatedAt, syncStatus, unit',
  transactions: '++txnId, itemId, date, syncStatus',
})
