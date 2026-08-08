import { useState, useEffect } from 'react'
import OfflinePage from './pages/OfflinePage'
import OnlinePage from './pages/OnlinePage'
import { syncAll } from './sync/syncService'

export default function App() {
  const [activePage, setActivePage] = useState('offline')
  const [isOnline, setIsOnline] = useState(navigator.onLine)
  const [syncing, setSyncing] = useState(false)
  const [syncMsg, setSyncMsg] = useState('')

  useEffect(() => {
    const online = () => setIsOnline(true)
    const offline = () => setIsOnline(false)
    window.addEventListener('online', online)
    window.addEventListener('offline', offline)
    return () => {
      window.removeEventListener('online', online)
      window.removeEventListener('offline', offline)
    }
  }, [])

  async function handleSync() {
    setSyncing(true)
    setSyncMsg('')
    try {
      const { totalSynced, totalFailed } = await syncAll()
      if (totalFailed > 0) {
        setSyncMsg(`${totalSynced} synced, ${totalFailed} failed`)
      } else if (totalSynced === 0) {
        setSyncMsg('Everything already synced')
      } else {
        setSyncMsg(`${totalSynced} record${totalSynced !== 1 ? 's' : ''} synced`)
      }
    } catch (err) {
      setSyncMsg(err.message || 'Sync failed')
    } finally {
      setSyncing(false)
      setTimeout(() => setSyncMsg(''), 3000)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col max-w-md mx-auto relative">

      {/* Top Bar */}
      <div className="bg-white px-4 py-3 border-b border-gray-200 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-green-500' : 'bg-gray-300'}`} />
          <span className="text-xs text-gray-400">{isOnline ? 'Online' : 'Offline'}</span>
        </div>
        <div className="flex items-center gap-2">
          {syncMsg && (
            <span className="text-xs text-gray-500">{syncMsg}</span>
          )}
          <button
            onClick={handleSync}
            disabled={!isOnline || syncing}
            className="flex items-center gap-1.5 bg-blue-600 text-white text-xs font-medium px-3 py-1.5 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            {syncing ? 'Syncing...' : 'Sync'}
          </button>
        </div>
      </div>

      {/* Page Content */}
      <div className="flex-1 overflow-y-auto pb-20">
        {activePage === 'offline' ? <OfflinePage /> : <OnlinePage />}
      </div>

      {/* Bottom Navigation */}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-white border-t border-gray-200 flex">
        <button
          onClick={() => setActivePage('offline')}
          className={`flex-1 py-3 flex flex-col items-center gap-1 text-xs font-medium transition-colors
            ${activePage === 'offline' ? 'text-blue-600' : 'text-gray-400'}`}
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0v10l-8 4m-8-4V7m8 4v10" />
          </svg>
          Inventory
        </button>

        <button
          onClick={() => setActivePage('online')}
          className={`flex-1 py-3 flex flex-col items-center gap-1 text-xs font-medium transition-colors
            ${activePage === 'online' ? 'text-blue-600' : 'text-gray-400'}`}
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
          Reports
        </button>
      </div>

    </div>
  )
}
