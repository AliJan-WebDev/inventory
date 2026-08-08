import { useState, useEffect } from 'react'
import { fetchItemReport, fetchDateReport, fetchOverallReport, fetchAllInventoryFromCloud } from '../sync/reportsService'
import { restoreItemsFromCloud, getAllItems } from '../db/inventoryDb'

const TABS = ['Overall', 'By Item', 'By Date']

export default function OnlinePage() {
  const [activeTab, setActiveTab] = useState('Overall')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [data, setData] = useState(null)

  // By Item
  const [items, setItems] = useState([])
  const [selectedItemId, setSelectedItemId] = useState('')

  useEffect(() => {
    getAllItems().then(setItems)
  }, [])

  // By Date
  const today = new Date().toISOString().slice(0, 10)
  const [date, setDate] = useState(today)

  // Restore
  const [restoreMsg, setRestoreMsg] = useState('')
  const [restoring, setRestoring] = useState(false)

  const isOnline = navigator.onLine

  async function handleFetch() {
    setError('')
    setData(null)
    setLoading(true)
    try {
      if (activeTab === 'Overall') {
        const res = await fetchOverallReport()
        setData(res)
      } else if (activeTab === 'By Item') {
        if (!selectedItemId) return setError('Select an item')
        const res = await fetchItemReport(selectedItemId)
        setData(res)
      } else {
        const res = await fetchDateReport(date)
        setData(res)
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleRestore() {
    setRestoreMsg('')
    setRestoring(true)
    try {
      const { items } = await fetchAllInventoryFromCloud()
      const { restored, skipped } = await restoreItemsFromCloud(items)
      setRestoreMsg(`${restored} item${restored !== 1 ? 's' : ''} restored, ${skipped} already up to date`)
    } catch (err) {
      setRestoreMsg('Restore failed: ' + err.message)
    } finally {
      setRestoring(false)
      setTimeout(() => setRestoreMsg(''), 4000)
    }
  }

  if (!isOnline) {
    return (
      <div className="flex flex-col items-center justify-center mt-32 px-6 text-center">
        <div className="w-14 h-14 rounded-full bg-gray-100 flex items-center justify-center mb-4">
          <svg xmlns="http://www.w3.org/2000/svg" className="w-7 h-7 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 5.636a9 9 0 010 12.728M15.536 8.464a5 5 0 010 7.072M12 12h.01M8.464 15.536a5 5 0 010-7.072M5.636 18.364a9 9 0 010-12.728" />
          </svg>
        </div>
        <p className="text-gray-600 font-medium">You are offline</p>
        <p className="text-gray-400 text-sm mt-1">Connect to internet to view reports</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col">

      {/* Header */}
      <div className="bg-white px-4 py-4 border-b border-gray-200 flex items-center justify-between">
        <h1 className="text-lg font-semibold text-gray-800">Reports</h1>
        <button
          onClick={handleRestore}
          disabled={restoring}
          className="flex items-center gap-1.5 border border-blue-600 text-blue-600 text-xs font-medium px-3 py-1.5 rounded-lg disabled:opacity-40"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className={`w-3.5 h-3.5 ${restoring ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
          </svg>
          {restoring ? 'Restoring...' : 'Restore'}
        </button>
      </div>

      {restoreMsg && (
        <div className="mx-4 mt-3 bg-blue-50 text-blue-700 text-xs px-3 py-2 rounded-lg">
          {restoreMsg}
        </div>
      )}

      {/* Tabs */}
      <div className="flex bg-white border-b border-gray-200 px-4 gap-4">
        {TABS.map(tab => (
          <button
            key={tab}
            onClick={() => { setActiveTab(tab); setData(null); setError('') }}
            className={`py-3 text-sm font-medium border-b-2 transition-colors
              ${activeTab === tab ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-400'}`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="px-4 pt-4 flex gap-2">
        {activeTab === 'By Item' && (
          <select
            value={selectedItemId}
            onChange={e => setSelectedItemId(e.target.value)}
            className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-blue-500 bg-white"
          >
            <option value="">Select item...</option>
            {items.map(item => (
              <option key={item.itemId} value={item.itemId}>
                {item.name}{item.variant ? ` — ${item.variant}` : ''}
              </option>
            ))}
          </select>
        )}
        {activeTab === 'By Date' && (
          <input
            type="date"
            value={date}
            onChange={e => setDate(e.target.value)}
            className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-blue-500"
          />
        )}
        <button
          onClick={handleFetch}
          disabled={loading}
          className="bg-blue-600 text-white text-sm font-medium px-5 py-2 rounded-lg disabled:opacity-50"
        >
          {loading ? '...' : 'Search'}
        </button>
      </div>

      {error && <p className="text-xs text-red-500 px-4 mt-2">{error}</p>}

      {/* Results */}
      {data && (
        <div className="px-4 mt-4 flex flex-col gap-3 pb-6">

          {/* Summary Card */}
          <div className="bg-green-600 rounded-2xl px-5 py-4 text-white">
            <p className="text-sm opacity-80">Total Profit</p>
            <p className="text-3xl font-bold mt-1">Rs. {Number(data.totalProfit).toFixed(0)}</p>
            {data.totalQuantitySold !== undefined && (
              <p className="text-xs opacity-70 mt-1">Total Qty Sold: {data.totalQuantitySold}</p>
            )}
          </div>

          {/* Transaction List */}
          <p className="text-xs text-gray-400 font-medium uppercase tracking-wide mt-1">Transactions</p>
          {data.transactions.length === 0 ? (
            <p className="text-sm text-gray-400 text-center mt-4">No transactions found</p>
          ) : (
            data.transactions.map((txn, i) => (
              <div key={i} className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-gray-800 text-sm">{txn.itemName}</p>
                    {txn.variant && <p className="text-xs text-gray-400">{txn.variant}</p>}
                    <p className="text-xs text-gray-400 mt-0.5">{txn.date}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-gray-800">Rs. {(txn.sellPrice * txn.quantitySold).toFixed(0)}</p>
                    <p className="text-xs text-green-600 font-medium">+Rs. {Number(txn.profit).toFixed(0)}</p>
                    <p className="text-xs text-gray-400">Qty: {txn.quantitySold}</p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

    </div>
  )
}
