import { useState } from 'react'
import { getGmailAuthUrl, gmailCompleteAuth } from '../api/client'

function Step({ n, title, children }) {
  return (
    <div className="flex gap-4">
      <div className="shrink-0 w-8 h-8 rounded-full bg-brand-600 text-white flex items-center justify-center text-sm font-bold">
        {n}
      </div>
      <div className="flex-1 pb-6">
        <h3 className="font-semibold text-slate-700 mb-2">{title}</h3>
        {children}
      </div>
    </div>
  )
}

export default function GmailSetupPage() {
  const [authUrl, setAuthUrl] = useState('')
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [authLoading, setAuthLoading] = useState(false)
  const [msg, setMsg] = useState({ type: '', text: '' })

  const fetchAuthUrl = async () => {
    setLoading(true)
    setMsg({ type: '', text: '' })
    try {
      const res = await getGmailAuthUrl()
      setAuthUrl(res.data.auth_url)
    } catch (e) {
      setMsg({
        type: 'error',
        text: e.response?.data?.detail || 'Failed to get auth URL. Ensure credentials.json is set up on the backend.',
      })
    } finally {
      setLoading(false)
    }
  }

  const completeAuth = async () => {
    if (!code.trim()) { setMsg({ type: 'error', text: 'Paste the authorization code first.' }); return }
    setAuthLoading(true)
    setMsg({ type: '', text: '' })
    try {
      await gmailCompleteAuth(code.trim())
      setMsg({ type: 'success', text: '✅ Gmail authenticated! token.json has been saved. You can now fetch threads.' })
      setCode('')
    } catch (e) {
      setMsg({ type: 'error', text: e.response?.data?.detail || 'Authentication failed. Check the code and try again.' })
    } finally {
      setAuthLoading(false)
    }
  }

  return (
    <div className="p-8 max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">🔗 Gmail OAuth Setup</h1>
        <p className="text-slate-500 text-sm mt-1">Connect your Gmail account to enable thread-based email generation</p>
      </div>

      {/* Prerequisites */}
      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 mb-6">
        <h3 className="font-semibold text-amber-800 mb-2">📋 Prerequisites (one-time setup)</h3>
        <ol className="text-sm text-amber-700 space-y-1.5 list-decimal list-inside">
          <li>Go to <a href="https://console.cloud.google.com" target="_blank" rel="noreferrer" className="underline">Google Cloud Console</a> and create/select a project</li>
          <li>Enable the <strong>Gmail API</strong> for your project</li>
          <li>Create OAuth credentials → <strong>Web Application</strong> type</li>
          <li>Add your backend URL as redirect URI: <code className="bg-amber-100 px-1 rounded text-xs">https://your-backend.northflank.app/gmail/auth-callback</code></li>
          <li>Download <code className="bg-amber-100 px-1 rounded text-xs">credentials.json</code> and place it in the backend's <code className="bg-amber-100 px-1 rounded text-xs">credentials/</code> folder</li>
        </ol>
      </div>

      {/* Steps */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
        <div className="divide-y divide-slate-100">
          <Step n={1} title="Get the Authorization URL">
            <p className="text-sm text-slate-500 mb-3">
              Click below to generate the Google OAuth URL. The backend will read your <code className="bg-slate-100 px-1 rounded text-xs">credentials.json</code> and return a URL for you to open in your browser.
            </p>
            <button
              onClick={fetchAuthUrl}
              disabled={loading}
              className="px-5 py-2.5 bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold rounded-xl transition-colors disabled:opacity-60"
            >
              {loading ? 'Generating URL…' : '🔗 Get Auth URL'}
            </button>
            {authUrl && (
              <div className="mt-3 space-y-2">
                <a
                  href={authUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-xl transition-colors"
                >
                  🌐 Open in Google (grants access)
                </a>
                <div>
                  <p className="text-xs text-slate-400 mb-1">Or copy the URL manually:</p>
                  <textarea
                    readOnly
                    value={authUrl}
                    rows={3}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono bg-slate-50 resize-none"
                  />
                </div>
              </div>
            )}
          </Step>

          <div className="pt-5 mt-1">
            <Step n={2} title="Grant Access in Your Browser">
              <p className="text-sm text-slate-500">
                Open the URL above, sign in with your Google account, and click <strong>Allow</strong>. Google will redirect you to your backend's <code className="bg-slate-100 px-1 rounded text-xs">/gmail/auth-callback</code> URL automatically.
              </p>
              <div className="mt-3 bg-slate-50 rounded-xl p-3 text-sm text-slate-600">
                <p className="font-semibold mb-1">If the redirect works automatically:</p>
                <p>You're done! The token was saved. You can now generate emails with Gmail context.</p>
              </div>
            </Step>
          </div>

          <div className="pt-5 mt-1">
            <Step n={3} title="Manual Code Entry (if redirect fails)">
              <p className="text-sm text-slate-500 mb-3">
                If the redirect page shows an error, copy the <code className="bg-slate-100 px-1 rounded text-xs">code=</code> parameter from the browser's address bar and paste it below.
              </p>
              <div className="space-y-3">
                <textarea
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  rows={3}
                  placeholder="Paste the authorization code here (the value after code= in the redirect URL)"
                  className="w-full px-3 py-2.5 border-2 border-slate-200 rounded-xl text-sm focus:outline-none focus:border-brand-500 resize-none font-mono"
                />
                <button
                  onClick={completeAuth}
                  disabled={authLoading}
                  className="px-5 py-2.5 bg-slate-700 hover:bg-slate-800 text-white text-sm font-semibold rounded-xl transition-colors disabled:opacity-60"
                >
                  {authLoading ? 'Authenticating…' : '✓ Complete Authentication'}
                </button>
              </div>
            </Step>
          </div>
        </div>

        {msg.text && (
          <div className={`mt-4 border rounded-xl px-4 py-3 text-sm ${
            msg.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}>
            {msg.text}
          </div>
        )}
      </div>

      {/* Info box */}
      <div className="mt-4 bg-blue-50 border border-blue-200 rounded-2xl p-4 text-sm text-blue-700">
        <strong>ℹ️ Note:</strong> The token is saved as <code className="bg-blue-100 px-1 rounded text-xs">token.json</code> on the backend server. It persists and auto-refreshes. You only need to do this once, or again if the token expires and cannot be refreshed.
      </div>
    </div>
  )
}
