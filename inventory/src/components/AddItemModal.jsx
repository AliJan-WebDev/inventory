import { useState } from 'react'
import { addItem } from '../db/inventoryDb'

const UNITS = ['pieces', 'kg', 'g', 'liters', 'ml', 'dozens', 'meters']

const empty = {
  name: '',
  variant: '',
  costPrice: '',
  sellPrice: '',
  quantity: '',
  unit: 'pieces',
  lowStockThreshold: '5',
}

export default function AddItemModal({ onClose, onAdded }) {
  const [form, setForm] = useState(empty)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  function handleChange(e) {
    setForm(f => ({ ...f, [e.target.name]: e.target.value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    const name = form.name.trim()
    const costPrice = Number(form.costPrice)
    const sellPrice = Number(form.sellPrice)
    const quantity = Number(form.quantity)
    const lowStockThreshold = Number(form.lowStockThreshold)

    if (!name) return setError('Item name is required')
    if (name.length > 50) return setError('Item name must be under 50 characters')
    if (!form.costPrice) return setError('Cost price is required')
    if (costPrice <= 0) return setError('Cost price must be greater than 0')
    if (!form.sellPrice) return setError('Sell price is required')
    if (sellPrice <= 0) return setError('Sell price must be greater than 0')
    if (sellPrice < costPrice) return setError('Sell price cannot be less than cost price')
    const wholeNumberUnits = ['pieces', 'dozens']
    if (!form.quantity) return setError('Quantity is required')
    if (quantity <= 0) return setError('Quantity must be greater than 0')
    if (wholeNumberUnits.includes(form.unit) && !Number.isInteger(quantity))
      return setError(`Quantity must be a whole number for ${form.unit}`)
    if (lowStockThreshold < 0) return setError('Low stock threshold cannot be negative')
    if (lowStockThreshold > quantity) return setError('Low stock threshold cannot be more than quantity')

    setLoading(true)
    try {
      await addItem({ ...form, lowStockThreshold })
      onAdded()
      onClose()
    } catch (err) {
      setError('Failed to add item. Try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />

      <div className="relative w-full max-w-md bg-white rounded-t-2xl px-4 pt-4 pb-8 shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="w-10 h-1 bg-gray-200 rounded-full mx-auto mb-4" />
        <h2 className="text-base font-semibold text-gray-800 mb-4">Add New Item</h2>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">

          <div>
            <label className="text-xs text-gray-500 font-medium">Item Name *</label>
            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="e.g. Rice"
              className="w-full mt-1 px-3 py-2.5 border border-gray-200 rounded-lg text-sm outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="text-xs text-gray-500 font-medium">Variant <span className="text-gray-300">(optional)</span></label>
            <input
              name="variant"
              value={form.variant}
              onChange={handleChange}
              placeholder="e.g. 5kg bag"
              className="w-full mt-1 px-3 py-2.5 border border-gray-200 rounded-lg text-sm outline-none focus:border-blue-500"
            />
          </div>

          <div className="flex gap-3">
            <div className="flex-1">
              <label className="text-xs text-gray-500 font-medium">Cost Price *</label>
              <input
                name="costPrice"
                type="number"
                value={form.costPrice}
                onChange={handleChange}
                placeholder="0"
                className="w-full mt-1 px-3 py-2.5 border border-gray-200 rounded-lg text-sm outline-none focus:border-blue-500"
              />
            </div>
            <div className="flex-1">
              <label className="text-xs text-gray-500 font-medium">Sell Price *</label>
              <input
                name="sellPrice"
                type="number"
                value={form.sellPrice}
                onChange={handleChange}
                placeholder="0"
                className="w-full mt-1 px-3 py-2.5 border border-gray-200 rounded-lg text-sm outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="flex gap-3">
            <div className="flex-1">
              <label className="text-xs text-gray-500 font-medium">Quantity *</label>
              <input
                name="quantity"
                type="number"
                value={form.quantity}
                onChange={handleChange}
                placeholder="0"
                className="w-full mt-1 px-3 py-2.5 border border-gray-200 rounded-lg text-sm outline-none focus:border-blue-500"
              />
            </div>
            <div className="flex-1">
              <label className="text-xs text-gray-500 font-medium">Unit</label>
              <select
                name="unit"
                value={form.unit}
                onChange={handleChange}
                className="w-full mt-1 px-3 py-2.5 border border-gray-200 rounded-lg text-sm outline-none focus:border-blue-500 bg-white"
              >
                {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs text-gray-500 font-medium">Low Stock Alert — warn when qty below</label>
            <input
              name="lowStockThreshold"
              type="number"
              value={form.lowStockThreshold}
              onChange={handleChange}
              placeholder="5"
              className="w-full mt-1 px-3 py-2.5 border border-gray-200 rounded-lg text-sm outline-none focus:border-blue-500"
            />
          </div>

          {error && <p className="text-xs text-red-500">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="mt-2 bg-blue-600 text-white font-medium py-3 rounded-xl text-sm disabled:opacity-50"
          >
            {loading ? 'Adding...' : 'Add Item'}
          </button>

        </form>
      </div>
    </div>
  )
}
