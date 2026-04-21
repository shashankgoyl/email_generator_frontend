import { useState, useEffect, useCallback } from 'react'
import { adminListUsers, adminAddUser, adminDeleteUser, adminResetPassword } from '../api/client'

function Section({ title, children }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
      <h2 className="font-bold text-slate-700 text-base">{title}</h2>
      {children}
    </div>
  )
}

function Alert({ type, msg }) {
  if (!msg) return null
  const styles = {
    success: 'bg-emerald-50 border-emerald-200 text-emerald-700',
    error: 'bg-red-50 border-red-200 text-red-700',
    info: 'bg-blue-50 border-blue-200 text-blue-700',
  }
  return (
    <div className={`border rounded-xl px-4 py-3 text-sm ${styles[type] || styles.info}`}>{msg}</div>
  )
}

export default function AdminPage() {
  // Admin key setup
  const [adminKey, setAdminKey] = useState(() => localStorage.getItem('adminKey') || '')
  const [keySaved, setKeySaved] = useState(!!localStorage.getItem('adminKey'))

  const saveKey = () => {
    localStorage.setItem('adminKey', adminKey)
    setKeySaved(true)
    loadUsers()
  }

  // User list
  const [users, setUsers] = useState([])
  const [usersLoading, setUsersLoading] = useState(false)
  const [usersError, setUsersError] = useState('')

  const loadUsers = useCallback(async () => {
    if (!localStorage.getItem('adminKey')) return
    setUsersLoading(true)
    setUsersError('')
    try {
      const res = await adminListUsers()
      setUsers(res.data.users || [])
    } catch (e) {
      setUsersError(e.response?.data?.detail || 'Failed to load users. Check admin key.')
    } finally {
      setUsersLoading(false)
    }
  }, [])

  useEffect(() => { if (keySaved) loadUsers() }, [keySaved, loadUsers])

  // Add user
  const [newEmail, setNewEmail] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [addMsg, setAddMsg] = useState({ type: '', text: '' })
  const [adding, setAdding] = useState(false)

  const handleAdd = async (e) => {
    e.preventDefault()
    setAdding(true)
    setAddMsg({ type: '', text: '' })
    try {
      await adminAddUser(newEmail, newPassword)
      setAddMsg({ type: 'success', text: `User '${newEmail}' created successfully.` })
      setNewEmail('')
      setNewPassword('')
      loadUsers()
    } catch (err) {
      setAddMsg({ type: 'error', text: err.response?.data?.detail || 'Failed to add user.' })
    } finally {
      setAdding(false)
    }
  }

  // Delete user
  const handleDelete = async (email) => {
    if (!confirm(`Delete user '${email}'? This cannot be undone.`)) return
    try {
      await adminDeleteUser(email)
      setUsers(prev => prev.filter(u => u.email !== email))
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to delete user.')
    }
  }

  // Reset password
  const [resetEmail, setResetEmail] = useState('')
  const [resetPwd, setResetPwd] = useState('')
  const [resetMsg, setResetMsg] = useState({ type: '', text: '' })
  const [resetting, setResetting] = useState(false)

  const handleReset = async (e) => {
    e.preventDefault()
    setResetting(true)
    setResetMsg({ type: '', text: '' })
    try {
      await adminResetPassword(resetEmail, resetPwd)
      setResetMsg({ type: 'success', text: `Password reset for '${resetEmail}'.` })
      setResetEmail('')
      setResetPwd('')
    } catch (err) {
      setResetMsg({ type: 'error', text: err.response?.data?.detail || 'Failed to reset password.' })
    } finally {
      setResetting(false)
    }
  }

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-6">
      <div className="mb-2">
        <h1 className="text-2xl font-bold text-slate-800">⚙️ Admin Panel</h1>
        <p className="text-slate-500 text-sm mt-1">Manage users and system settings</p>
      </div>

      {/* Admin Key */}
      <Section title="🔑 Admin API Key">
        <p className="text-sm text-slate-500">
          Enter your <code className="bg-slate-100 px-1 rounded text-xs">ADMIN_SECRET_KEY</code> from the backend .env file.
          It's stored only in your browser's localStorage.
        </p>
        <div className="flex gap-3">
          <input
            type="password"
            value={adminKey}
            onChange={(e) => setAdminKey(e.target.value)}
            placeholder="Paste your admin secret key here"
            className="flex-1 px-4 py-2.5 border-2 border-slate-200 rounded-xl text-sm focus:outline-none focus:border-brand-500"
          />
          <button
            onClick={saveKey}
            className="px-5 py-2.5 bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold rounded-xl transition-colors"
          >
            Save & Load
          </button>
        </div>
        {keySaved && <p className="text-xs text-emerald-600">✓ Admin key saved. Loading users…</p>}
      </Section>

      {/* User List */}
      <Section title="👥 All Users">
        {usersLoading ? (
          <p className="text-sm text-slate-400">Loading…</p>
        ) : usersError ? (
          <Alert type="error" msg={usersError} />
        ) : users.length === 0 ? (
          <p className="text-sm text-slate-400">No users found. Save your admin key above to load users.</p>
        ) : (
          <div className="overflow-hidden rounded-xl border border-slate-200">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="text-left px-4 py-3 font-semibold text-slate-600">ID</th>
                  <th className="text-left px-4 py-3 font-semibold text-slate-600">Email</th>
                  <th className="text-left px-4 py-3 font-semibold text-slate-600">Created</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr key={u.id} className="border-b border-slate-50 hover:bg-slate-50">
                    <td className="px-4 py-3 text-slate-500">#{u.id}</td>
                    <td className="px-4 py-3 font-medium text-slate-700">{u.email}</td>
                    <td className="px-4 py-3 text-slate-400">{new Date(u.created_at).toLocaleDateString()}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => handleDelete(u.email)}
                        className="text-slate-300 hover:text-red-500 transition-colors text-base"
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
        <button
          onClick={loadUsers}
          className="text-xs text-brand-600 hover:text-brand-700 font-medium"
        >
          ↻ Refresh list
        </button>
      </Section>

      {/* Add User */}
      <Section title="➕ Add New User">
        <form onSubmit={handleAdd} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide block mb-1">Email</label>
              <input
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                required
                placeholder="user@example.com"
                className="w-full px-3 py-2.5 border-2 border-slate-200 rounded-xl text-sm focus:outline-none focus:border-brand-500"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide block mb-1">Password</label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                minLength={6}
                placeholder="Min 6 characters"
                className="w-full px-3 py-2.5 border-2 border-slate-200 rounded-xl text-sm focus:outline-none focus:border-brand-500"
              />
            </div>
          </div>
          <Alert type={addMsg.type} msg={addMsg.text} />
          <button
            type="submit"
            disabled={adding}
            className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-xl transition-colors disabled:opacity-60"
          >
            {adding ? 'Adding…' : '+ Add User'}
          </button>
        </form>
      </Section>

      {/* Reset Password */}
      <Section title="🔒 Reset Password">
        <form onSubmit={handleReset} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide block mb-1">User Email</label>
              <input
                type="email"
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                required
                placeholder="user@example.com"
                className="w-full px-3 py-2.5 border-2 border-slate-200 rounded-xl text-sm focus:outline-none focus:border-brand-500"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide block mb-1">New Password</label>
              <input
                type="password"
                value={resetPwd}
                onChange={(e) => setResetPwd(e.target.value)}
                required
                minLength={6}
                placeholder="Min 6 characters"
                className="w-full px-3 py-2.5 border-2 border-slate-200 rounded-xl text-sm focus:outline-none focus:border-brand-500"
              />
            </div>
          </div>
          <Alert type={resetMsg.type} msg={resetMsg.text} />
          <button
            type="submit"
            disabled={resetting}
            className="px-5 py-2.5 bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold rounded-xl transition-colors disabled:opacity-60"
          >
            {resetting ? 'Resetting…' : '🔒 Reset Password'}
          </button>
        </form>
      </Section>
    </div>
  )
}
