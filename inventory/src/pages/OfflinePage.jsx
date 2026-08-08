import { useEffect, useState } from 'react'
import { getAllItems, getTotalProfit, deleteItem, getRecentTransactions } from '../db/inventoryDb'
import AddItemModal from '../components/AddItemModal'
import EditItemModal from '../components/EditItemModal'
import RestockModal from '../components/RestockModal'
import SellItemModal from '../components/SellItemModal'
import CartSheet from '../components/CartSheet'

export default function OfflinePage() {
  const [items, setItems] = useState([])
  const [totalProfit, setTotalProfit] = useState(0)
  const [recentSales, setRecentSales] = useState([])
  const [search, setSearch] = useState('')
  const [showAddModal, setShowAddModal] = useState(false)
  const [editItem, setEditItem] = useState(null)
  const [restockItem, setRestockItem] = useState(null)
  const [sellItem, setSellItem] = useState(null)
  const [showCart, setShowCart] = useState(false)
  const [cart, setCart] = useState([])

  const filteredItems = items.filter(item =>
    item.name.toLowerCase().includes(search.toLowerCase()) ||
    (item.variant && item.variant.toLowerCase().includes(search.toLowerCase()))
  )

  async function loadItems() {
    const data = await getAllItems()
    setItems(data)
    console.log(data);
  }

  async function loadProfit() {
    const profit = await getTotalProfit()
    setTotalProfit(profit)
  }

  async function loadRecentSales() {
    const txns = await getRecentTransactions(10)
    setRecentSales(txns)
  }

  useEffect(() => {
    loadItems()
    loadProfit()
    loadRecentSales()
  }, [])

  useEffect(() => {
    console.log(cart)
  }, [cart])

  function handleAddToCart(item, quantity) {
    setCart(prev => {
      const existing = prev.findIndex(c => c.item.itemId === item.itemId)
      if (existing !== -1) {
        const updated = [...prev]
        updated[existing] = { item, quantity: updated[existing].quantity + quantity }
        return updated
      }
      return [...prev, { item, quantity }]
    })
  }

  function handleRemoveFromCart(index) {
    setCart(prev => prev.filter((_, i) => i !== index))
  }

  function handleSaleComplete() {
    setCart([])
    loadItems()
    loadProfit()
    loadRecentSales()
  }

  async function handleDelete(itemId) {
    if (!window.confirm('Delete this item?')) return
    await deleteItem(itemId)
    loadItems()
  }


  return (
    <div className="flex flex-col">

      {/* Header */}
      <div className="bg-white px-4 py-4 border-b border-gray-200 flex items-center justify-between">
        <h1 className="text-lg font-semibold text-gray-800">Inventory</h1>
        <button
          onClick={() => setShowAddModal(true)}
          className="bg-blue-600 text-white text-sm font-medium px-4 py-2 rounded-lg"
        >
          + Add Item
        </button>
      </div>

      {/* Total Profit Card */}
      <div className="mx-4 mt-4 bg-green-600 rounded-2xl px-5 py-4 text-white">
        <p className="text-sm opacity-80">Total Profit</p>
        <p className="text-3xl font-bold mt-1">Rs. {totalProfit.toFixed(0)}</p>
        <p className="text-xs opacity-60 mt-1">From all transactions</p>
      </div>

      {/* Search Bar */}
      <div className="px-4 pt-3">
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search items..."
          className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm outline-none focus:border-blue-500"
        />
      </div>

      {/* Stock List */}
      <div className="px-4 py-3 flex flex-col gap-3">
        {items.length === 0 ? (
          <div className="text-center text-gray-400 mt-20">
            <p className="text-base">No items yet</p>
            <p className="text-sm mt-1">Tap + Add Item to get started</p>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="text-center text-gray-400 mt-10">
            <p className="text-sm">No items match "{search}"</p>
          </div>
        ) : (
          filteredItems.map(item => (
            <div key={item.itemId} className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-gray-800">{item.name}</p>
                  {item.variant && (
                    <p className="text-xs text-gray-400 mt-0.5">{item.variant}</p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-medium px-2 py-1 rounded-full
                    ${item.quantity <= (item.lowStockThreshold ?? 5) ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'}`}>
                    {item.quantity} {item.unit || 'pieces'}
                  </span>
                  <button
                    onClick={() => setEditItem(item)}
                    className="text-gray-400 hover:text-blue-600 p-1"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                  </button>
                  <button
                    onClick={() => handleDelete(item.itemId)}
                    className="text-red-400 hover:text-red-600 p-1"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              </div>
              <div className="flex items-center gap-4 mt-3">
                <div>
                  <p className="text-xs text-gray-400">Cost</p>
                  <p className="text-sm font-medium text-gray-700">Rs. {item.costPrice}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-400">Sell</p>
                  <p className="text-sm font-medium text-gray-700">Rs. {item.sellPrice}</p>
                </div>
                <div className="ml-auto flex gap-2">
                  <button
                    onClick={() => setRestockItem(item)}
                    className="border border-blue-600 text-blue-600 text-sm font-medium px-3 py-1.5 rounded-lg"
                  >
                    + Stock
                  </button>
                  <button
                    onClick={() => setSellItem(item)}
                    disabled={item.quantity === 0}
                    className="bg-blue-600 text-white text-sm font-medium px-4 py-1.5 rounded-lg disabled:opacity-40"
                  >
                    Sell
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Recent Sales */}
      {recentSales.length > 0 && (
        <div className="px-4 pb-6">
          <p className="text-xs text-gray-400 font-medium uppercase tracking-wide mb-2">Recent Sales</p>
          <div className="flex flex-col gap-2">
            {recentSales.map((txn, i) => (
              <div key={i} className="bg-white rounded-xl px-4 py-3 border border-gray-100 shadow-sm flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-800">{txn.itemName}</p>
                  {txn.variant && <p className="text-xs text-gray-400">{txn.variant}</p>}
                  <p className="text-xs text-gray-400 mt-0.5">{txn.date}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold text-gray-800">Rs. {(txn.sellPrice * txn.quantitySold).toFixed(0)}</p>
                  <p className="text-xs text-green-600">+Rs. {Number(txn.profit).toFixed(0)}</p>
                  <p className="text-xs text-gray-400">Qty: {txn.quantitySold}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Floating Cart Button */}
      {cart.length > 0 && (
        <button
          onClick={() => setShowCart(true)}
          className="fixed bottom-20 right-4 bg-green-600 text-white rounded-full px-5 py-3 shadow-lg flex items-center gap-2 text-sm font-medium z-40"
        >
          <span className="bg-white text-green-600 rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold">
            {cart.length}
          </span>
          View Cart · Rs. {cart.reduce((s, c) => s + c.item.sellPrice * c.quantity, 0).toFixed(0)}
        </button>
      )}

      {/* Modals */}
      {showAddModal && (
        <AddItemModal
          onClose={() => setShowAddModal(false)}
          onAdded={loadItems}
        />
      )}

      {editItem && (
        <EditItemModal
          item={editItem}
          onClose={() => setEditItem(null)}
          onUpdated={loadItems}
        />
      )}

      {restockItem && (
        <RestockModal
          item={restockItem}
          onClose={() => setRestockItem(null)}
          onRestocked={loadItems}
        />
      )}

      {sellItem && (
        <SellItemModal
          item={sellItem}
          onClose={() => setSellItem(null)}
          onAddToCart={handleAddToCart}
        />
      )}

      {showCart && (
        <CartSheet
          cart={cart}
          onClose={() => setShowCart(false)}
          onSaleComplete={handleSaleComplete}
          onRemoveItem={handleRemoveFromCart}
        />
      )}

    </div>
  )
}
