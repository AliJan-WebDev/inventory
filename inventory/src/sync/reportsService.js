import { API_URL, API_KEY } from '../config'

const headers = {
  'Content-Type': 'application/json',
  'x-api-key': API_KEY,
}

export async function fetchItemReport(itemId) {
  const res = await fetch(`${API_URL}/reports/item?itemId=${itemId}`, { headers })
  if (!res.ok) throw new Error('Failed to fetch item report')
  return res.json()
}

export async function fetchDateReport(date) {
  const res = await fetch(`${API_URL}/reports/date?date=${date}`, { headers })
  if (!res.ok) throw new Error('Failed to fetch date report')
  return res.json()
}

export async function fetchOverallReport() {
  const res = await fetch(`${API_URL}/reports/overall`, { headers })
  if (!res.ok) throw new Error('Failed to fetch overall report')
  return res.json()
}

export async function fetchAllInventoryFromCloud() {
  const res = await fetch(`${API_URL}/inventory`, { headers })
  if (!res.ok) throw new Error('Failed to fetch inventory from cloud')
  return res.json()
}
