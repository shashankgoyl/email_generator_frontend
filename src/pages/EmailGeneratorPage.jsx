import { useState } from 'react'
import { fetchThreads, generateEmail, generateMultiple } from '../api/client'

const TONES = ['professional', 'friendly', 'formal', 'casual', 'persuasive', 'empathetic']

// ── Sub-components ──────────────────────────────────────────────────────────
function Step({ n, label, active, done }) {
  return (
    <div className={`flex items-center gap-2 text-sm font-medium ${done ? 'text-emerald-600' : active ? 'text-brand-600' : 'text-slate-400'}`}>
      <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${done ? 'bg-emerald-100 text-emerald-600' : active ? 'bg-brand-100 text-brand-600' : 'bg-slate-100'}`}>
        {done ? '✓' : n}
      </span>
      {label}
    </div>
  )
}

function ThreadCard({ thread, selected, onSelect }) {
  return (
    <div
      onClick={() => onSelect(thread)}
      className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${selected ? 'border-brand-500 bg-brand-50' : 'border-slate-200 hover:border-slate-300 bg-white'}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-semibold text-sm text-slate-800 truncate">{thread.subject || '(No Subject)'}</p>
          <p className="text-xs text-slate-500 mt-0.5">{thread.email_count} emails · {thread.participants?.slice(0, 2).join(', ')}</p>
          <p className="text-xs text-slate-400 mt-1 line-clamp-2">{thread.snippet}</p>
        </div>
        {selected && <span className="text-brand-500 shrink-0">✓</span>}
      </div>
    </div>
  )
}

// ── Main Page ────────────────────────────────────────────────────────────────
export default function EmailGeneratorPage() {
  const [step, setStep] = useState(1) // 1: config, 2: threads, 3: result

  // Step 1 config
  const [addresses, setAddresses] = useState('')
  const [goal, setGoal] = useState('')
  const [tone, setTone] = useState('professional')
  const [mode, setMode] = useState('single') // single | multiple
  const [provider, setProvider] = useState('gmail')
  const [maxEmails, setMaxEmails] = useState(100)

  // Step 2 threads
  const [threadsData, setThreadsData] = useState(null) // MultiAddressThreadsResponse
  const [selectedThread, setSelectedThread] = useState(null)
  const [selectedAddress, setSelectedAddress] = useState('')

  // Step 3 result
  const [result, setResult] = useState(null)
  const [results, setResults] = useState([]) // for multiple

  // Loading & errors
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // ── Fetch Threads ──────────────────────────────────────────────────────────
  const handleFetchThreads = async () => {
    if (!addresses.trim()) { setError('Enter at least one email address.'); return }
    setError('')
    setLoading(true)
    setSelectedThread(null)
    try {
      const res = await fetchThreads({
        email_addresses: addresses,
        email_goal: goal,
        provider,
        max_emails: maxEmails,
      })
      setThreadsData(res.data)
      const firstAddr = res.data.addresses_data?.[0]
      setSelectedAddress(firstAddr?.email_address || '')
      setStep(2)
    } catch (e) {
      setError(e.response?.data?.detail || e.message || 'Failed to fetch threads.')
    } finally {
      setLoading(false)
    }
  }

  // ── Generate from thread ───────────────────────────────────────────────────
  const handleGenerateFromThread = async () => {
    if (!selectedThread) { setError('Select a thread first.'); return }
    setError('')
    setLoading(true)
    try {
      const res = await generateEmail({
        email_address: selectedAddress,
        thread_id: selectedThread.thread_id,
        email_goal: goal,
        provider,
        tone,
        max_emails: maxEmails,
      })
      setResult(res.data)
      setStep(3)
    } catch (e) {
      setError(e.response?.data?.detail || e.message || 'Generation failed.')
    } finally {
      setLoading(false)
    }
  }

  // ── Generate new (no thread) ───────────────────────────────────────────────
  const handleGenerateNew = async () => {
    if (!addresses.trim()) { setError('Enter at least one email address.'); return }
    if (!goal.trim()) { setError('Enter an email goal.'); return }
    setError('')
    setLoading(true)
    try {
      if (mode === 'multiple') {
        const res = await generateMultiple({
          email_addresses: addresses,
          email_goal: goal,
          tone,
          provider,
          max_emails: maxEmails,
        })
        setResults(res.data.emails || [])
        setResult(null)
      } else {
        const addrList = addresses.split(',').map(a => a.trim()).filter(Boolean)
        const res = await generateEmail({
          email_address: addrList[0],
          thread_id: null, // new email
          email_goal: goal,
          tone,
        })
        setResult(res.data)
        setResults([])
      }
      setStep(3)
    } catch (e) {
      setError(e.response?.data?.detail || e.message || 'Generation failed.')
    } finally {
      setLoading(false)
    }
  }

  const reset = () => {
    setStep(1); setThreadsData(null); setSelectedThread(null)
    setResult(null); setResults([]); setError('')
  }

  // ── Current address threads ────────────────────────────────────────────────
  const currentAddrData = threadsData?.addresses_data?.find(a => a.email_address === selectedAddress)
  const displayThreads = currentAddrData?.relevant_threads?.length
    ? currentAddrData.relevant_threads
    : currentAddrData?.threads || []

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">✉️ Generate Email</h1>
        <p className="text-slate-500 text-sm mt-1">AI-powered email generation with optional Gmail context</p>
      </div>

      {/* Step indicator */}
      <div className="flex items-center gap-4 mb-8">
        <Step n={1} label="Configure" active={step === 1} done={step > 1} />
        <div className="flex-1 h-px bg-slate-200" />
        <Step n={2} label="Select Thread" active={step === 2} done={step > 2} />
        <div className="flex-1 h-px bg-slate-200" />
        <Step n={3} label="Generated Email" active={step === 3} done={false} />
      </div>

      {error && (
        <div className="mb-4 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">
          {error}
        </div>
      )}

      {/* ── STEP 1: Config ── */}
      {step === 1 && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-5">
          {/* Mode */}
          <div className="flex gap-3">
            {[['single', 'Single Address'], ['multiple', 'Multiple Addresses']].map(([v, l]) => (
              <button
                key={v}
                onClick={() => setMode(v)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${mode === v ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
              >
                {l}
              </button>
            ))}
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-600 mb-1.5">
              Email Address{mode === 'multiple' ? 'es (comma-separated)' : ''}
            </label>
            <input
              type="text"
              value={addresses}
              onChange={(e) => setAddresses(e.target.value)}
              placeholder={mode === 'multiple' ? 'alice@co.com, bob@co.com' : 'contact@example.com'}
              className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl text-sm focus:outline-none focus:border-brand-500"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-600 mb-1.5">Email Goal</label>
            <textarea
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              rows={3}
              placeholder="E.g. Follow up on the proposal we sent last week, 150 words, friendly tone"
              className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl text-sm focus:outline-none focus:border-brand-500 resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-600 mb-1.5">Tone</label>
              <select
                value={tone}
                onChange={(e) => setTone(e.target.value)}
                className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl text-sm focus:outline-none focus:border-brand-500 bg-white"
              >
                {TONES.map(t => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-600 mb-1.5">Provider</label>
              <select
                value={provider}
                onChange={(e) => setProvider(e.target.value)}
                className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl text-sm focus:outline-none focus:border-brand-500 bg-white"
              >
                <option value="gmail">Gmail</option>
              </select>
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              onClick={handleFetchThreads}
              disabled={loading}
              className="flex-1 py-3 bg-slate-700 hover:bg-slate-800 text-white font-semibold rounded-xl text-sm transition-colors disabled:opacity-60"
            >
              {loading ? '⏳ Fetching…' : '🔍 Fetch Gmail Threads First'}
            </button>
            <button
              onClick={handleGenerateNew}
              disabled={loading}
              className="flex-1 py-3 bg-brand-600 hover:bg-brand-700 text-white font-semibold rounded-xl text-sm transition-colors disabled:opacity-60"
            >
              {loading ? '⏳ Generating…' : '✨ Generate New Email'}
            </button>
          </div>
        </div>
      )}

      {/* ── STEP 2: Select Thread ── */}
      {step === 2 && threadsData && (
        <div className="space-y-4">
          {/* Address tabs */}
          {threadsData.addresses_data?.length > 1 && (
            <div className="flex gap-2 flex-wrap">
              {threadsData.addresses_data.map(a => (
                <button
                  key={a.email_address}
                  onClick={() => { setSelectedAddress(a.email_address); setSelectedThread(null) }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${selectedAddress === a.email_address ? 'bg-brand-600 text-white' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'}`}
                >
                  {a.email_address}
                </button>
              ))}
            </div>
          )}

          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-semibold text-slate-700">
                  {displayThreads.length > 0
                    ? `${displayThreads.length} thread${displayThreads.length > 1 ? 's' : ''} found`
                    : 'No relevant threads found'}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {currentAddrData?.relevant_threads?.length ? 'Filtered by goal' : 'All threads'}
                </p>
              </div>
              <button onClick={reset} className="text-xs text-slate-400 hover:text-slate-600">← Back</button>
            </div>

            {displayThreads.length === 0 ? (
              <div className="text-center py-8 text-slate-400">
                <p className="text-lg mb-2">📭</p>
                <p className="text-sm">No matching threads. Use "Generate New Email" below.</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                {displayThreads.map(t => (
                  <ThreadCard
                    key={t.thread_id}
                    thread={t}
                    selected={selectedThread?.thread_id === t.thread_id}
                    onSelect={setSelectedThread}
                  />
                ))}
              </div>
            )}
          </div>

          <div className="flex gap-3">
            <button
              onClick={handleGenerateNew}
              disabled={loading}
              className="flex-1 py-3 bg-slate-600 hover:bg-slate-700 text-white font-semibold rounded-xl text-sm transition-colors disabled:opacity-60"
            >
              {loading ? '⏳ Generating…' : '✨ Generate Without Thread Context'}
            </button>
            {selectedThread && (
              <button
                onClick={handleGenerateFromThread}
                disabled={loading}
                className="flex-1 py-3 bg-brand-600 hover:bg-brand-700 text-white font-semibold rounded-xl text-sm transition-colors disabled:opacity-60"
              >
                {loading ? '⏳ Generating…' : '🚀 Generate From Selected Thread'}
              </button>
            )}
          </div>
        </div>
      )}

      {/* ── STEP 3: Results ── */}
      {step === 3 && (
        <div className="space-y-4">
          {/* Single result */}
          {result && (
            <EmailResultCard result={result} onReset={reset} />
          )}

          {/* Multiple results */}
          {results.length > 0 && results.map((r, i) => (
            <EmailResultCard key={i} result={r} onReset={undefined} />
          ))}

          <button onClick={reset} className="w-full py-3 border-2 border-slate-200 hover:border-slate-300 text-slate-600 font-semibold rounded-xl text-sm transition-colors">
            ← Generate Another Email
          </button>
        </div>
      )}
    </div>
  )
}

// ── Result card ──────────────────────────────────────────────────────────────
function EmailResultCard({ result, onReset }) {
  const [body, setBody] = useState(result.email || '')
  const [subject, setSubject] = useState(result.subject || '')
  const [copied, setCopied] = useState(false)

  const copy = () => {
    navigator.clipboard.writeText(`Subject: ${subject}\n\n${body}`)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (!result.success) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-2xl p-5">
        <p className="font-semibold text-red-700">❌ Failed for {result.email_address}</p>
        <p className="text-sm text-red-600 mt-1">{result.message}</p>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
      <div className="flex items-start justify-between mb-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="bg-emerald-100 text-emerald-700 text-xs font-semibold px-2 py-0.5 rounded-full">
              ✓ Generated
            </span>
            {result.intent && (
              <span className="bg-brand-100 text-brand-700 text-xs font-semibold px-2 py-0.5 rounded-full capitalize">
                {result.intent}
              </span>
            )}
            {result.is_new_email && (
              <span className="bg-amber-100 text-amber-700 text-xs font-semibold px-2 py-0.5 rounded-full">
                New Email
              </span>
            )}
          </div>
          <p className="text-sm text-slate-500 mt-1">To: {result.email_address}</p>
          {result.thread_subject && (
            <p className="text-xs text-slate-400">Re: {result.thread_subject} ({result.thread_email_count} emails)</p>
          )}
        </div>
        <button onClick={copy} className="text-sm px-3 py-1.5 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors">
          {copied ? '✓ Copied!' : '📋 Copy'}
        </button>
      </div>

      {/* Subject */}
      <div className="mb-3">
        <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Subject</label>
        <input
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-brand-500"
        />
      </div>

      {/* Body */}
      <div>
        <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Email Body</label>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={12}
          className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-brand-500 resize-none font-mono"
        />
      </div>

      {result.session_id && (
        <p className="text-xs text-slate-400 mt-2">Session: {result.session_id}</p>
      )}
    </div>
  )
}
