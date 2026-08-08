import { useState } from 'react'

export default function SellItemModal({ item, onClose, onAddToCart }) {
  const [quantity, setQuantity] = useState('')
  const [error, setError] = useState('')

  const wholeNumberUnits = ['pieces', 'dozens']

  function handleAdd() {
    setError('')
    const qty = Number(quantity)
    if (!quantity) return setError('Quantity is required')
    if (qty <= 0) return setError('Quantity must be greater than 0')
    if (wholeNumberUnits.includes(item.unit) && !Number.isInteger(qty))
      return setError(`${item.unit} must be a whole number`)
    if (qty > item.quantity) return setError(`Only ${item.quantity} ${item.unit || 'pieces'} in stock`)
    onAddToCart(item, qty)
    onClose()
  }

  const subtotal = quantity ? (Number(quantity) * item.sellPrice).toFixed(0) : '0'

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />

      <div className="relative w-full max-w-md bg-white rounded-t-2xl px-4 pt-4 pb-8 shadow-xl">
        <div className="w-10 h-1 bg-gray-200 rounded-full mx-auto mb-4" />

        <h2 className="text-base font-semibold text-gray-800">{item.name}</h2>
        {item.variant && <p className="text-xs text-gray-400 mb-3">{item.variant}</p>}

        <div className="flex gap-4 mb-4 mt-2">
          <div className="bg-gray-50 rounded-lg px-3 py-2 flex-1 text-center">
            <p className="text-xs text-gray-400">Sell Price</p>
            <p className="text-sm font-semibold text-gray-800">Rs. {item.sellPrice}</p>
          </div>
          <div className="bg-gray-50 rounded-lg px-3 py-2 flex-1 text-center">
            <p className="text-xs text-gray-400">In Stock</p>
            <p className="text-sm font-semibold text-gray-800">{item.quantity} {item.unit || 'pieces'}</p>
          </div>
          <div className="bg-blue-50 rounded-lg px-3 py-2 flex-1 text-center">
            <p className="text-xs text-blue-400">Subtotal</p>
            <p className="text-sm font-semibold text-blue-700">Rs. {subtotal}</p>
          </div>
        </div>

        <label className="text-xs text-gray-500 font-medium">Quantity</label>
        <input
          type="number"
          value={quantity}
          onChange={e => setQuantity(e.target.value)}
          placeholder="Enter quantity"
          autoFocus
          className="w-full mt-1 px-3 py-2.5 border border-gray-200 rounded-lg text-sm outline-none focus:border-blue-500"
        />

        {error && <p className="text-xs text-red-500 mt-2">{error}</p>}

        <button
          onClick={handleAdd}
          className="mt-4 w-full bg-blue-600 text-white font-medium py-3 rounded-xl text-sm"
        >
          Add to Cart
        </button>
      </div>
    </div>
  )
}
