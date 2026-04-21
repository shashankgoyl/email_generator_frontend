import { useState, useEffect, useCallback } from 'react'
import { getHistory, deleteSession, clearHistory, updateSession } from '../api/client'

function IntentBadge({ intent }) {
  const colors = {
    reply: 'bg-blue-100 text-blue-700',
    follow_up: 'bg-purple-100 text-purple-700',
    reminder: 'bg-amber-100 text-amber-700',
    inquiry: 'bg-teal-100 text-teal-700',
    new: 'bg-slate-100 text-slate-700',
  }
  return (
    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full capitalize ${colors[intent] || colors.new}`}>
      {intent || 'new'}
    </span>
  )
}

function SessionModal({ session, onClose, onSave }) {
  const [subject, setSubject] = useState(session.subject || '')
  const [body, setBody] = useState(session.email_body || '')
  const [saving, setSaving] = useState(false)
  const [copied, setCopied] = useState(false)

  const save = async () => {
    setSaving(true)
    try {
      await updateSession(session.session_id, { subject, email_body: body })
      onSave({ ...session, subject, email_body: body })
    } catch (e) {
      alert('Failed to save: ' + (e.response?.data?.detail || e.message))
    } finally {
      setSaving(false)
    }
  }

  const copy = () => {
    navigator.clipboard.writeText(`Subject: ${subject}\n\n${body}`)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2 className="font-bold text-slate-800">{session.email_address}</h2>
            <p className="text-xs text-slate-500">{session.session_id}</p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={copy} className="text-sm px-3 py-1.5 bg-slate-100 hover:bg-slate-200 rounded-lg">
              {copied ? '✓ Copied' : '📋 Copy'}
            </button>
            <button onClick={onClose} className="text-slate-400 hover:text-slate-600 text-xl px-2">×</button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Subject</label>
            <input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-brand-500"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Email Body</label>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={16}
              className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-brand-500 resize-none font-mono"
            />
          </div>
        </div>
        <div className="px-6 py-4 border-t border-slate-200 flex justify-end gap-3">
          <button onClick={onClose} className="px-5 py-2 border border-slate-200 rounded-xl text-sm text-slate-600 hover:bg-slate-50">
            Cancel
          </button>
          <button onClick={save} disabled={saving} className="px-5 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-sm font-semibold disabled:opacity-60">
            {saving ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function HistoryPage() {
  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState(null)
  const [clearing, setClearing] = useState(false)
  const [search, setSearch] = useState('')

  const load = useCallback(() => {
    setLoading(true)
    getHistory(100)
      .then(r => setSessions(r.data.sessions || []))
      .catch(() => setSessions([]))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { load() }, [load])

  const handleDelete = async (id, e) => {
    e.stopPropagation()
    if (!confirm('Delete this session?')) return
    await deleteSession(id)
    setSessions(prev => prev.filter(s => s.session_id !== id))
  }

  const handleClear = async () => {
    if (!confirm('Clear ALL history? This cannot be undone.')) return
    setClearing(true)
    await clearHistory()
    setSessions([])
    setClearing(false)
  }

  const filtered = sessions.filter(s =>
    !search ||
    s.email_address?.toLowerCase().includes(search.toLowerCase()) ||
    s.subject?.toLowerCase().includes(search.toLowerCase()) ||
    s.email_goal?.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">🕘 History</h1>
          <p className="text-slate-500 text-sm mt-1">{sessions.length} sessions saved</p>
        </div>
        {sessions.length > 0 && (
          <button
            onClick={handleClear}
            disabled={clearing}
            className="px-4 py-2 bg-red-50 hover:bg-red-100 text-red-600 text-sm font-medium rounded-xl transition-colors disabled:opacity-60"
          >
            {clearing ? 'Clearing…' : '🗑 Clear All'}
          </button>
        )}
      </div>

      {/* Search */}
      <div className="mb-4">
        <input
          type="text"
          placeholder="Search by email, subject or goal…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full px-4 py-2.5 border-2 border-slate-200 rounded-xl text-sm focus:outline-none focus:border-brand-500"
        />
      </div>

      {loading ? (
        <div className="text-center py-16 text-slate-400">Loading…</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-slate-400">
          <p className="text-4xl mb-3">📭</p>
          <p>{search ? 'No matching sessions.' : 'No history yet. Generate your first email!'}</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50">
                <th className="text-left px-5 py-3 font-semibold text-slate-600">Recipient</th>
                <th className="text-left px-5 py-3 font-semibold text-slate-600">Subject</th>
                <th className="text-left px-5 py-3 font-semibold text-slate-600">Intent</th>
                <th className="text-left px-5 py-3 font-semibold text-slate-600">Tone</th>
                <th className="text-left px-5 py-3 font-semibold text-slate-600">Date</th>
                <th className="px-5 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => (
                <tr
                  key={s.session_id}
                  onClick={() => setSelected(s)}
                  className="border-b border-slate-50 hover:bg-slate-50 cursor-pointer transition-colors"
                >
                  <td className="px-5 py-3 font-medium text-slate-700 truncate max-w-[150px]">{s.email_address}</td>
                  <td className="px-5 py-3 text-slate-600 truncate max-w-[200px]">{s.subject || '—'}</td>
                  <td className="px-5 py-3"><IntentBadge intent={s.intent} /></td>
                  <td className="px-5 py-3 text-slate-500 capitalize">{s.tone}</td>
                  <td className="px-5 py-3 text-slate-400 whitespace-nowrap">
                    {new Date(s.timestamp).toLocaleDateString()}
                  </td>
                  <td className="px-5 py-3">
                    <button
                      onClick={(e) => handleDelete(s.session_id, e)}
                      className="text-slate-300 hover:text-red-500 transition-colors px-2"
                    >
                      🗑
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selected && (
        <SessionModal
          session={selected}
          onClose={() => setSelected(null)}
          onSave={(updated) => {
            setSessions(prev => prev.map(s => s.session_id === updated.session_id ? updated : s))
            setSelected(null)
          }}
        />
      )}
    </div>
  )
}
