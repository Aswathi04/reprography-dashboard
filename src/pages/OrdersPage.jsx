import { useEffect, useState, useCallback, useRef } from 'react'
import { fetchOrders } from '../api'
import StatusBadge from '../components/StatusBadge'
import OrderDrawer from '../components/OrderDrawer'
import { formatTime } from '../utils/format'
import { RefreshCw, Loader2, AlertTriangle, Search } from 'lucide-react'

const TABS = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'completed', label: 'Completed' },
]

const REFRESH_INTERVAL = 15000 // 15 seconds

export default function OrdersPage() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [activeTab, setActiveTab] = useState('all')
  const [search, setSearch] = useState('')
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [refreshing, setRefreshing] = useState(false)
  const [countdown, setCountdown] = useState(REFRESH_INTERVAL / 1000)
  const timerRef = useRef(null)
  const countdownRef = useRef(null)

  const loadOrders = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true)
    else if (!orders.length) setLoading(true)
    setError(null)
    try {
      const data = await fetchOrders()
      setOrders(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
      setRefreshing(false)
      setCountdown(REFRESH_INTERVAL / 1000)
    }
  }, [orders.length])

  // Auto-refresh
  useEffect(() => {
    loadOrders()
    timerRef.current = setInterval(() => loadOrders(), REFRESH_INTERVAL)
    return () => clearInterval(timerRef.current)
  }, []) // eslint-disable-line

  // Countdown ticker
  useEffect(() => {
    countdownRef.current = setInterval(() => {
      setCountdown((prev) => (prev <= 1 ? REFRESH_INTERVAL / 1000 : prev - 1))
    }, 1000)
    return () => clearInterval(countdownRef.current)
  }, [])

  const filteredOrders = orders.filter((o) => {
    const matchTab = activeTab === 'all' || o.status === activeTab
    const matchSearch =
      !search ||
      String(o.order_number || o.id).toLowerCase().includes(search.toLowerCase()) ||
      (o.customer_name || '').toLowerCase().includes(search.toLowerCase())
    return matchTab && matchSearch
  })

  const tabCounts = TABS.reduce((acc, t) => {
    acc[t.key] = t.key === 'all' ? orders.length : orders.filter((o) => o.status === t.key).length
    return acc
  }, {})

  return (
    <div>
      {/* Page header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Order Queue</h1>
          <p className="text-slate-400 text-sm mt-0.5">{orders.length} total orders</p>
        </div>

        {/* Refresh status */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            Auto-refresh in {countdown}s
          </div>
          <button
            id="btn-manual-refresh"
            onClick={() => loadOrders(true)}
            disabled={refreshing}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm rounded-lg transition disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Tabs + Search */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-4">
        <div className="flex bg-slate-800/50 rounded-xl p-1 gap-1 flex-wrap">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              id={`tab-${tab.key}`}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-150 ${
                activeTab === tab.key
                  ? 'bg-slate-700 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab.label}
              <span
                className={`text-xs px-1.5 py-0.5 rounded-full ${
                  activeTab === tab.key
                    ? 'bg-violet-500/20 text-violet-300'
                    : 'bg-slate-700 text-slate-500'
                }`}
              >
                {tabCounts[tab.key]}
              </span>
            </button>
          ))}
        </div>

        <div className="relative sm:ml-auto">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none" />
          <input
            id="orders-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or order #"
            className="pl-9 pr-4 py-2 bg-slate-800 border border-slate-700 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-violet-500 w-full sm:w-64 transition"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl overflow-hidden">
        {loading && (
          <div className="flex items-center justify-center py-20 gap-3">
            <Loader2 className="w-6 h-6 text-violet-400 animate-spin" />
            <span className="text-slate-400">Loading orders…</span>
          </div>
        )}

        {error && !loading && (
          <div className="flex flex-col items-center justify-center py-16 gap-3 px-4 text-center">
            <AlertTriangle className="w-8 h-8 text-amber-400" />
            <p className="text-slate-400 text-sm">{error}</p>
            <button
              onClick={() => loadOrders(true)}
              className="px-4 py-2 text-sm bg-slate-800 hover:bg-slate-700 text-white rounded-lg transition"
            >
              Retry
            </button>
          </div>
        )}

        {!loading && !error && (
          <>
            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-800">
                    <th className="px-5 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                      Order #
                    </th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                      Customer
                    </th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                      Time
                    </th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                      Colour
                    </th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                      Sides
                    </th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                      Copies
                    </th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                      Paper
                    </th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/50">
                  {filteredOrders.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="text-center py-12 text-slate-500 text-sm">
                        No orders found.
                      </td>
                    </tr>
                  ) : (
                    filteredOrders.map((order) => (
                      <tr
                        key={order.id}
                        id={`order-row-${order.id}`}
                        onClick={() => setSelectedOrder(order)}
                        className="order-row cursor-pointer hover:bg-slate-800/60 transition-colors"
                      >
                        <td className="px-5 py-3.5 text-sm font-mono font-medium text-violet-400">
                          #{order.order_number || order.id}
                        </td>
                        <td className="px-5 py-3.5 text-sm text-slate-200 font-medium">
                          {order.customer_name || '—'}
                        </td>
                        <td className="px-5 py-3.5 text-sm text-slate-400">
                          {formatTime(order.created_at)}
                        </td>
                        <td className="px-5 py-3.5 text-sm text-slate-300 capitalize">
                          {order.colour || order.color || '—'}
                        </td>
                        <td className="px-5 py-3.5 text-sm text-slate-300 capitalize">
                          {order.sides || '—'}
                        </td>
                        <td className="px-5 py-3.5 text-sm text-slate-300">
                          {order.copies ?? '—'}
                        </td>
                        <td className="px-5 py-3.5 text-sm text-slate-300 capitalize">
                          {order.paper || order.paper_size || '—'}
                        </td>
                        <td className="px-5 py-3.5">
                          <StatusBadge status={order.status} />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Mobile card list */}
            <div className="md:hidden divide-y divide-slate-800/50">
              {filteredOrders.length === 0 ? (
                <p className="text-center py-12 text-slate-500 text-sm">No orders found.</p>
              ) : (
                filteredOrders.map((order) => (
                  <div
                    key={order.id}
                    onClick={() => setSelectedOrder(order)}
                    className="p-4 cursor-pointer hover:bg-slate-800/50 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div>
                        <span className="text-sm font-mono font-semibold text-violet-400">
                          #{order.order_number || order.id}
                        </span>
                        <p className="text-base font-medium text-white mt-0.5">
                          {order.customer_name || '—'}
                        </p>
                      </div>
                      <StatusBadge status={order.status} />
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400">
                      <span>{formatTime(order.created_at)}</span>
                      <span className="capitalize">{order.colour || order.color || '—'}</span>
                      <span className="capitalize">{order.sides || '—'}</span>
                      <span>{order.copies ?? '—'} copies</span>
                      <span className="capitalize">{order.paper || order.paper_size || '—'}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </>
        )}
      </div>

      {/* Drawer */}
      {selectedOrder && (
        <OrderDrawer
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
          onRefresh={() => loadOrders(true)}
        />
      )}
    </div>
  )
}
