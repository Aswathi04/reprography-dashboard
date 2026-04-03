export default function StatusBadge({ status }) {
  const config = {
    pending: {
      label: 'Pending',
      classes: 'bg-amber-500/15 text-amber-400 border-amber-500/25',
      dot: 'bg-amber-400',
    },
    in_progress: {
      label: 'In Progress',
      classes: 'bg-blue-500/15 text-blue-400 border-blue-500/25',
      dot: 'bg-blue-400',
    },
    completed: {
      label: 'Completed',
      classes: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/25',
      dot: 'bg-emerald-400',
    },
    expired: {
      label: 'Expired',
      classes: 'bg-slate-500/15 text-slate-400 border-slate-500/25',
      dot: 'bg-slate-400',
    },
  }

  const cfg = config[status] || config.expired

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${cfg.classes}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  )
}
