import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { getStats, getHealth } from '../api/client'
import { useAuth } from '../contexts/AuthContext'

function StatCard({ label, value, icon, color }) {
  return (
    <div className={`bg-white rounded-xl p-5 border-l-4 ${color} shadow-sm`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-slate-500">{label}</p>
          <p className="text-3xl font-bold text-slate-800 mt-1">{value ?? '—'}</p>
        </div>
        <span className="text-3xl">{icon}</span>
      </div>
    </div>
  )
}

export default function DashboardPage() {
  const { user } = useAuth()
  const [stats, setStats] = useState(null)
  const [health, setHealth] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([getStats(), getHealth()])
      .then(([sRes, hRes]) => {
        setStats(sRes.data.stats)
        setHealth(hRes.data)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const intentData = stats?.intent_breakdown || {}

  return (
    <div className="p-8 max-w-5xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-800">
          Welcome back, {user?.email?.split('@')[0]} 👋
        </h1>
        <p className="text-slate-500 text-sm mt-1">Here's your email generation overview.</p>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 gap-4 mb-8">
        <Link
          to="/generate"
          className="flex items-center gap-4 bg-brand-600 hover:bg-brand-700 text-white rounded-xl p-5 transition-colors"
        >
          <span className="text-3xl">✉️</span>
          <div>
            <p className="font-semibold">Generate Email</p>
            <p className="text-xs text-brand-200 mt-0.5">AI-powered with Gmail context</p>
          </div>
        </Link>
        <Link
          to="/history"
          className="flex items-center gap-4 bg-white hover:bg-slate-50 text-slate-700 rounded-xl p-5 border border-slate-200 transition-colors shadow-sm"
        >
          <span className="text-3xl">🕘</span>
          <div>
            <p className="font-semibold">View History</p>
            <p className="text-xs text-slate-500 mt-0.5">Browse past generated emails</p>
          </div>
        </Link>
      </div>

      {/* Stats */}
      {loading ? (
        <div className="text-center py-10 text-slate-400">Loading stats…</div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <StatCard label="Total Generated" value={stats?.total_generations} icon="📧" color="border-brand-500" />
            <StatCard label="Saved Sessions" value={stats?.current_sessions} icon="💾" color="border-emerald-500" />
            <StatCard label="Reply Emails" value={intentData.reply} icon="↩️" color="border-blue-500" />
            <StatCard label="Follow-ups" value={intentData.follow_up} icon="🔄" color="border-amber-500" />
          </div>

          {/* System Status */}
          <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm">
            <h2 className="font-semibold text-slate-700 mb-3">System Status</h2>
            <div className="grid grid-cols-3 gap-4 text-sm">
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${health?.status === 'healthy' ? 'bg-emerald-500' : 'bg-red-500'}`} />
                <span className="text-slate-600">API {health?.status === 'healthy' ? 'Online' : 'Offline'}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${health?.database?.status === 'connected' ? 'bg-emerald-500' : 'bg-red-500'}`} />
                <span className="text-slate-600">Database {health?.database?.status === 'connected' ? 'Connected' : 'Error'}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span className="text-slate-600">LLM {health?.llm?.model || 'Connected'}</span>
              </div>
            </div>
            {stats?.last_generation && (
              <p className="text-xs text-slate-400 mt-3">
                Last generation: {new Date(stats.last_generation).toLocaleString()}
              </p>
            )}
          </div>
        </>
      )}
    </div>
  )
}
