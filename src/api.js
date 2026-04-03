const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY
const RAILWAY_URL = import.meta.env.VITE_RAILWAY_URL

const supabaseHeaders = {
  apikey: SUPABASE_ANON_KEY,
  Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
  'Content-Type': 'application/json',
}

// ─── Supabase ────────────────────────────────────────────────────────────────

export async function fetchOrders() {
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/orders?order=created_at.desc&select=*`,
    { headers: supabaseHeaders }
  )
  if (!res.ok) throw new Error(`Failed to fetch orders: ${res.status}`)
  return res.json()
}

export async function fetchUsageSnapshots() {
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/usage_snapshots?order=snapshot_at.desc&limit=1&select=*`,
    { headers: supabaseHeaders }
  )
  if (!res.ok) throw new Error(`Failed to fetch usage: ${res.status}`)
  return res.json()
}

// ─── Railway ─────────────────────────────────────────────────────────────────

export async function fetchSignedUrl(orderId) {
  const res = await fetch(`${RAILWAY_URL}/orders/${orderId}/signed-url`)
  if (!res.ok) throw new Error(`Failed to fetch signed URL: ${res.status}`)
  const data = await res.json()
  // Support both { url: '...' } and { signed_url: '...' } shapes
  return data.url || data.signed_url || data
}

export async function startOrder(orderId) {
  const res = await fetch(`${RAILWAY_URL}/orders/${orderId}/start`, {
    method: 'POST',
  })
  if (!res.ok) throw new Error(`Failed to start order: ${res.status}`)
  return res.json()
}

export async function completeOrder(orderId) {
  const res = await fetch(`${RAILWAY_URL}/orders/${orderId}/complete`, {
    method: 'POST',
  })
  if (!res.ok) throw new Error(`Failed to complete order: ${res.status}`)
  return res.json()
}
