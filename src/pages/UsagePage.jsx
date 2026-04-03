import { useEffect, useState } from 'react'
import { fetchUsageSnapshots } from '../api'
import { formatDateTime } from '../utils/format'
import { Loader2, AlertTriangle, Database, BarChart2, Clock } from 'lucide-react'

const MAX_DB_MB = 500
const MAX_ORDERS = 100 // visual cap for the bar; adapt if needed

function ProgressBar({ value, max, label, sublabel, colorClass }) {
  const pct = Math.min(100, Math.round((value / max) * 100))

  const autoColor =
    colorClass ||
    (pct >= 90
      ? 'from-red-500 to-red-400'
      : pct >= 60
        ? 'from-amber-500 to-amber-400'
        : 'from-emerald-500 to-emerald-400')

  const trackColor =
    pct >= 90 ? 'bg-red-500/10' : pct >= 60 ? 'bg-amber-500/10' : 'bg-emerald-500/10'

  const textColor =
    pct >= 90 ? 'text-red-400' : pct >= 60 ? 'text-amber-400' : 'text-emerald-400'

  return (
    <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5">
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="text-base font-semibold text-white">{label}</h3>
          {sublabel && <p className="text-xs text-slate-500 mt-0.5">{sublabel}</p>}
        </div>
        <span className={`text-2xl font-bold ${textColor}`}>{pct}%</span>
      </div>

      {/* Track */}
      <div className={`w-full h-3 rounded-full ${trackColor} bg-slate-800 overflow-hidden`}>
        <div
          className={`h-full rounded-full bg-gradient-to-r progress-fill ${autoColor}`}
          style={{ width: `${pct}%` }}
        />
      </div>

      {/* Values */}
      <div className="flex justify-between mt-2">
        <span className={`text-sm font-semibold ${textColor}`}>
          {value}
        </span>
        <span className="text-sm text-slate-500">/ {max}</span>
      </div>
    </div>
  )
}

function StatCard({ icon: Icon, label, value, sub, iconClass }) {
  return (
    <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 flex items-start gap-4">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${iconClass}`}>
        <Icon className="w-5 h-5" />
      </div>
      <div>
        <p className="text-xs text-slate-500 mb-0.5">{label}</p>
        <p className="text-xl font-bold text-white">{value}</p>
        {sub && <p className="text-xs text-slate-500 mt-0.5">{sub}</p>}
      </div>
    </div>
  )
}

export default function UsagePage() {
  const [snapshot, setSnapshot] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await fetchUsageSnapshots()
      setSnapshot(data?.[0] || null)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const dbMb = snapshot?.supabase_db_mb ?? 0
  const ordersMonth = snapshot?.orders_this_month ?? 0

  return (
    <div>
      {/* Page header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white tracking-tight">Usage</h1>
        <p className="text-slate-400 text-sm mt-0.5">Resource consumption overview</p>
      </div>

      {loading && (
        <div className="flex items-center justify-center py-24 gap-3">
          <Loader2 className="w-6 h-6 text-violet-400 animate-spin" />
          <span className="text-slate-400">Loading usage data…</span>
        </div>
      )}

      {error && !loading && (
        <div className="flex flex-col items-center justify-center py-20 gap-3 text-center">
          <AlertTriangle className="w-8 h-8 text-amber-400" />
          <p className="text-slate-400 text-sm">{error}</p>
          <button
            onClick={load}
            className="px-4 py-2 text-sm bg-slate-800 hover:bg-slate-700 text-white rounded-lg transition"
          >
            Retry
          </button>
        </div>
      )}

      {!loading && !error && snapshot && (
        <>
          {/* Snapshot timestamp */}
          <div className="flex items-center gap-2 mb-5 text-xs text-slate-500">
            <Clock className="w-3.5 h-3.5" />
            Last snapshot: {formatDateTime(snapshot.snapshot_at)}
          </div>

          {/* Stat cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
            <StatCard
              icon={BarChart2}
              label="Orders This Month"
              value={ordersMonth}
              iconClass="bg-violet-500/15 text-violet-400"
            />
            <StatCard
              icon={Database}
              label="Database Usage"
              value={`${dbMb.toFixed(1)} MB`}
              sub={`of ${MAX_DB_MB} MB`}
              iconClass="bg-cyan-500/15 text-cyan-400"
            />
            <StatCard
              icon={Clock}
              label="Snapshot Time"
              value={new Date(snapshot.snapshot_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}
              sub={new Date(snapshot.snapshot_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
              iconClass="bg-slate-600/40 text-slate-400"
            />
          </div>

          {/* Progress bars */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <ProgressBar
              value={ordersMonth}
              max={MAX_ORDERS}
              label="Orders This Month"
              sublabel={`${ordersMonth} orders (visual limit: ${MAX_ORDERS})`}
            />
            <ProgressBar
              value={parseFloat(dbMb.toFixed(2))}
              max={MAX_DB_MB}
              label="Supabase Database"
              sublabel={`${dbMb.toFixed(2)} MB of ${MAX_DB_MB} MB used`}
            />
          </div>

          {/* Legend */}
          <div className="mt-6 flex flex-wrap gap-4 text-xs text-slate-500">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-emerald-500" />
              &lt; 60% — Good
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-amber-500" />
              60–89% — Caution
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-red-500" />
              90%+ — Critical
            </div>
          </div>
        </>
      )}

      {!loading && !error && !snapshot && (
        <div className="flex flex-col items-center justify-center py-20 gap-2 text-center">
          <Database className="w-10 h-10 text-slate-600" />
          <p className="text-slate-500">No usage data available yet.</p>
        </div>
      )}
    </div>
  )
}
