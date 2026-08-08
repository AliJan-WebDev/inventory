import { useState } from 'react'
import { restockItem } from '../db/inventoryDb'

export default function RestockModal({ item, onClose, onRestocked }) {
  const [quantity, setQuantity] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const wholeNumberUnits = ['pieces', 'dozens']

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    const qty = Number(quantity)

    if (!quantity) return setError('Quantity is required')
    if (qty <= 0) return setError('Quantity must be greater than 0')
    if (wholeNumberUnits.includes(item.unit) && !Number.isInteger(qty))
      return setError(`Quantity must be a whole number for ${item.unit || 'pieces'}`)

    setLoading(true)
    try {
      await restockItem(item.itemId, qty)
      onRestocked()
      onClose()
    } catch (err) {
      setError('Failed to restock. Try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />

      <div className="relative w-full max-w-md bg-white rounded-t-2xl px-4 pt-4 pb-8 shadow-xl">
        <div className="w-10 h-1 bg-gray-200 rounded-full mx-auto mb-4" />

        <h2 className="text-base font-semibold text-gray-800">Restock Item</h2>
        <p className="text-sm text-gray-400 mt-0.5 mb-4">{item.name}{item.variant ? ` — ${item.variant}` : ''}</p>

        <div className="bg-gray-50 rounded-xl px-4 py-3 flex justify-between mb-4">
          <div>
            <p className="text-xs text-gray-400">Current Stock</p>
            <p className="text-lg font-bold text-gray-800">{item.quantity} <span className="text-sm font-normal text-gray-400">{item.unit || 'pieces'}</span></p>
          </div>
          {quantity > 0 && (
            <div className="text-right">
              <p className="text-xs text-gray-400">After Restock</p>
              <p className="text-lg font-bold text-green-600">{item.quantity + Number(quantity)} <span className="text-sm font-normal text-gray-400">{item.unit || 'pieces'}</span></p>
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div>
            <label className="text-xs text-gray-500 font-medium">Quantity to Add *</label>
            <input
              type="number"
              value={quantity}
              onChange={e => setQuantity(e.target.value)}
              placeholder="0"
              autoFocus
              className="w-full mt-1 px-3 py-2.5 border border-gray-200 rounded-lg text-sm outline-none focus:border-blue-500"
            />
          </div>

          {error && <p className="text-xs text-red-500">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="mt-2 bg-blue-600 text-white font-medium py-3 rounded-xl text-sm disabled:opacity-50"
          >
            {loading ? 'Restocking...' : 'Confirm Restock'}
          </button>
        </form>
      </div>
    </div>
  )
}
