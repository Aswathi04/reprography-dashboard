import { useEffect, useRef, useState, useCallback } from 'react'
import { X, Printer, CheckCircle, AlertTriangle, Loader2, RefreshCw } from 'lucide-react'
import StatusBadge from './StatusBadge'
import { fetchSignedUrl, startOrder, completeOrder } from '../api'
import { formatDateTime, formatField } from '../utils/format'

export default function OrderDrawer({ order, onClose, onRefresh }) {
  const [signedUrl, setSignedUrl] = useState(null)
  const [urlLoading, setUrlLoading] = useState(true)
  const [urlError, setUrlError] = useState(null)
  const [actionLoading, setActionLoading] = useState(null) // 'start' | 'complete'
  const [actionError, setActionError] = useState(null)
  const iframeRef = useRef(null)

  const loadSignedUrl = useCallback(async () => {
    setUrlLoading(true)
    setUrlError(null)
    try {
      const url = await fetchSignedUrl(order.id)
      setSignedUrl(url)
    } catch (err) {
      setUrlError(err.message)
    } finally {
      setUrlLoading(false)
    }
  }, [order.id])

  useEffect(() => {
    loadSignedUrl()
  }, [loadSignedUrl])

  // Handle iframe 403 by re-fetching URL
  const handleIframeLoad = () => {
    try {
      const iframeDoc = iframeRef.current?.contentDocument
      if (iframeDoc && iframeDoc.title?.toLowerCase().includes('403')) {
        loadSignedUrl()
      }
    } catch {
      // Cross-origin; ignore
    }
  }

  const handleStart = async () => {
    setActionLoading('start')
    setActionError(null)
    try {
      await startOrder(order.id)
      onRefresh()
    } catch (err) {
      setActionError(err.message)
    } finally {
      setActionLoading(null)
    }
  }

  const handleComplete = async () => {
    setActionLoading('complete')
    setActionError(null)
    try {
      await completeOrder(order.id)
      onRefresh()
      onClose()
    } catch (err) {
      setActionError(err.message)
    } finally {
      setActionLoading(null)
    }
  }

  const fields = [
    { label: 'Order Number', value: order.order_number || order.id },
    { label: 'Customer Name', value: order.customer_name },
    { label: 'Phone / Contact', value: order.phone || order.contact || order.customer_phone },
    { label: 'Colour', value: formatField(order.colour || order.color) },
    { label: 'Sides', value: formatField(order.sides) },
    { label: 'Copies', value: order.copies },
    { label: 'Paper Size', value: formatField(order.paper || order.paper_size) },
    { label: 'Pages', value: order.pages },
    { label: 'Created At', value: formatDateTime(order.created_at) },
    { label: 'Status', value: <StatusBadge status={order.status} /> },
  ].filter((f) => f.value !== undefined && f.value !== null && f.value !== '')

  return (
    <div className="fixed inset-0 z-50 flex justify-end drawer-overlay">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Panel */}
      <div className="drawer-panel relative w-full max-w-xl h-full bg-slate-900 border-l border-slate-700/50 flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
          <div>
            <h2 className="text-lg font-bold text-white">
              Order #{order.order_number || order.id}
            </h2>
            <p className="text-sm text-slate-400 mt-0.5">{order.customer_name}</p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto">
          {/* Order details */}
          <div className="px-5 py-4 border-b border-slate-800">
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">
              Order Details
            </h3>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
              {fields.map(({ label, value }) => (
                <div key={label}>
                  <dt className="text-xs text-slate-500 mb-0.5">{label}</dt>
                  <dd className="text-sm font-medium text-slate-200">{value}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Document preview */}
          <div className="px-5 py-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Document Preview
              </h3>
              <button
                onClick={loadSignedUrl}
                className="flex items-center gap-1 text-xs text-slate-400 hover:text-white transition"
                title="Reload preview"
              >
                <RefreshCw className="w-3 h-3" />
                Reload
              </button>
            </div>

            <div className="rounded-xl overflow-hidden border border-slate-700/50 bg-slate-800 min-h-96">
              {urlLoading && (
                <div className="flex flex-col items-center justify-center h-96 gap-3">
                  <Loader2 className="w-8 h-8 text-violet-400 animate-spin" />
                  <p className="text-sm text-slate-400">Loading preview…</p>
                </div>
              )}
              {urlError && !urlLoading && (
                <div className="flex flex-col items-center justify-center h-96 gap-3 px-6 text-center">
                  <AlertTriangle className="w-8 h-8 text-amber-400" />
                  <p className="text-sm text-slate-400">{urlError}</p>
                  <button
                    onClick={loadSignedUrl}
                    className="px-4 py-1.5 text-xs bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition"
                  >
                    Try again
                  </button>
                </div>
              )}
              {signedUrl && !urlLoading && (
                <iframe
                  ref={iframeRef}
                  src={signedUrl}
                  title="Document Preview"
                  className="w-full h-96"
                  onLoad={handleIframeLoad}
                  onError={loadSignedUrl}
                />
              )}
            </div>
          </div>
        </div>

        {/* Actions footer */}
        <div className="px-5 py-4 border-t border-slate-800 space-y-2.5">
          {actionError && (
            <div className="flex items-center gap-2 px-3 py-2 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-xs">
              <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
              {actionError}
            </div>
          )}

          {order.status !== 'completed' && order.status !== 'expired' && (
            <>
              {order.status === 'pending' && (
                <button
                  id="btn-mark-printing"
                  onClick={handleStart}
                  disabled={!!actionLoading}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-blue-600 hover:bg-blue-500 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold rounded-xl transition"
                >
                  {actionLoading === 'start' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Printer className="w-4 h-4" />
                  )}
                  Mark as Printing
                </button>
              )}

              <button
                id="btn-mark-done"
                onClick={handleComplete}
                disabled={!!actionLoading}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold rounded-xl transition shadow-lg shadow-emerald-500/20"
              >
                {actionLoading === 'complete' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <CheckCircle className="w-4 h-4" />
                )}
                Mark as Done & Notify Customer
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
