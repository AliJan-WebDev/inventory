import { useState } from 'react'
import { sellMultipleItems } from '../db/inventoryDb'

export default function CartSheet({ cart, onClose, onSaleComplete, onRemoveItem }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const totalBill = cart.reduce((sum, c) => sum + c.item.sellPrice * c.quantity, 0)

  async function handleConfirm() {
    setError('')
    setLoading(true)
    try {
      await sellMultipleItems(cart.map(c => ({ itemId: c.item.itemId, quantitySold: c.quantity })))
      onSaleComplete()
      onClose()
    } catch (err) {
      setError(err.message || 'Sale failed. Try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />

      <div className="relative w-full max-w-md bg-white rounded-t-2xl px-4 pt-4 pb-8 shadow-xl max-h-[80vh] flex flex-col">
        <div className="w-10 h-1 bg-gray-200 rounded-full mx-auto mb-4" />

        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-semibold text-gray-800">Cart</h2>
          <span className="text-xs text-gray-400">{cart.length} item{cart.length !== 1 ? 's' : ''}</span>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto flex flex-col gap-2 mb-4">
          {cart.map((c, i) => (
            <div key={i} className="flex items-center justify-between bg-gray-50 rounded-xl px-3 py-2.5">
              <div>
                <p className="text-sm font-medium text-gray-800">{c.item.name}</p>
                {c.item.variant && <p className="text-xs text-gray-400">{c.item.variant}</p>}
                <p className="text-xs text-gray-500 mt-0.5">
                  {c.quantity} × Rs. {c.item.sellPrice}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <p className="text-sm font-semibold text-gray-800">
                  Rs. {(c.quantity * c.item.sellPrice).toFixed(0)}
                </p>
                <button
                  onClick={() => onRemoveItem(i)}
                  className="text-red-400 text-lg leading-none"
                >
                  ×
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Total */}
        <div className="flex items-center justify-between border-t border-gray-100 pt-3 mb-4">
          <p className="text-sm font-medium text-gray-500">Total Bill</p>
          <p className="text-lg font-bold text-gray-900">Rs. {totalBill.toFixed(0)}</p>
        </div>

        {error && <p className="text-xs text-red-500 mb-2">{error}</p>}

        <button
          onClick={handleConfirm}
          disabled={loading}
          className="w-full bg-green-600 text-white font-medium py-3 rounded-xl text-sm disabled:opacity-50"
        >
          {loading ? 'Processing...' : 'Confirm Sale'}
        </button>
      </div>
    </div>
  )
}
