import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../utils/api'

export default function UserPortal() {
  const [view, setView] = useState('login')
  const [token, setToken] = useState(localStorage.getItem('userToken'))
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('userInfo') || 'null'))

  if (token && user) {
    return <UserDashboard user={user} onLogout={() => {
      localStorage.removeItem('userToken')
      localStorage.removeItem('userInfo')
      setToken(null)
      setUser(null)
    }} />
  }

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center">
      <div className="bg-slate-800 rounded-2xl shadow-2xl w-full max-w-md border border-slate-700 p-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-white">🏘️ Village API</h1>
          <p className="text-slate-400 mt-2">B2B Developer Portal</p>
        </div>

        {/* Tabs */}
        <div className="flex bg-slate-700 rounded-lg p-1 mb-6">
          {['login', 'register'].map(tab => (
            <button
              key={tab}
              onClick={() => setView(tab)}
              className={`flex-1 py-2 rounded-md text-sm font-medium capitalize transition-colors ${
                view === tab ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {view === 'login' 
          ? <LoginForm onSuccess={(token, user) => {
              localStorage.setItem('userToken', token)
              localStorage.setItem('userInfo', JSON.stringify(user))
              setToken(token)
              setUser(user)
            }} />
          : <RegisterForm onSuccess={() => setView('login')} />
        }
      </div>
    </div>
  )
}

function LoginForm({ onSuccess }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleLogin = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const res = await api.post('/api/auth/login', { email, password })
      onSuccess(res.data.token, res.data.user)
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleLogin} className="space-y-4">
      <div>
        <label className="text-slate-300 text-sm font-medium block mb-1">Email</label>
        <input
          type="email"
          value={email}
          onChange={e => setEmail(e.target.value)}
          className="w-full bg-slate-700 border border-slate-600 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-blue-500"
          placeholder="you@company.com"
          required
        />
      </div>
      <div>
        <label className="text-slate-300 text-sm font-medium block mb-1">Password</label>
        <input
          type="password"
          value={password}
          onChange={e => setPassword(e.target.value)}
          className="w-full bg-slate-700 border border-slate-600 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-blue-500"
          placeholder="••••••••"
          required
        />
      </div>
      {error && <div className="bg-red-500/20 border border-red-500 text-red-400 px-4 py-3 rounded-lg text-sm">{error}</div>}
      <button
        type="submit"
        disabled={loading}
        className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition-colors disabled:opacity-50"
      >
        {loading ? 'Logging in...' : 'Login'}
      </button>
    </form>
  )
}

function RegisterForm({ onSuccess }) {
  const [form, setForm] = useState({ email: '', password: '', businessName: '', phone: '' })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  const handleRegister = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      await api.post('/api/auth/register', form)
      setSuccess('Registration successful! Awaiting admin approval.')
      setTimeout(onSuccess, 2000)
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleRegister} className="space-y-4">
      <div>
        <label className="text-slate-300 text-sm font-medium block mb-1">Business Name</label>
        <input
          type="text"
          value={form.businessName}
          onChange={e => setForm({...form, businessName: e.target.value})}
          className="w-full bg-slate-700 border border-slate-600 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-blue-500"
          placeholder="Acme Corp"
          required
        />
      </div>
      <div>
        <label className="text-slate-300 text-sm font-medium block mb-1">Business Email</label>
        <input
          type="email"
          value={form.email}
          onChange={e => setForm({...form, email: e.target.value})}
          className="w-full bg-slate-700 border border-slate-600 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-blue-500"
          placeholder="you@company.com"
          required
        />
      </div>
      <div>
        <label className="text-slate-300 text-sm font-medium block mb-1">Phone Number</label>
        <input
          type="tel"
          value={form.phone}
          onChange={e => setForm({...form, phone: e.target.value})}
          className="w-full bg-slate-700 border border-slate-600 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-blue-500"
          placeholder="+91 98765 43210"
        />
      </div>
      <div>
        <label className="text-slate-300 text-sm font-medium block mb-1">Password</label>
        <input
          type="password"
          value={form.password}
          onChange={e => setForm({...form, password: e.target.value})}
          className="w-full bg-slate-700 border border-slate-600 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-blue-500"
          placeholder="Min 8 characters"
          minLength={8}
          required
        />
      </div>
      {error && <div className="bg-red-500/20 border border-red-500 text-red-400 px-4 py-3 rounded-lg text-sm">{error}</div>}
      {success && <div className="bg-green-500/20 border border-green-500 text-green-400 px-4 py-3 rounded-lg text-sm">{success}</div>}
      <button
        type="submit"
        disabled={loading}
        className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3 rounded-lg transition-colors disabled:opacity-50"
      >
        {loading ? 'Registering...' : 'Register Business'}
      </button>
    </form>
  )
}

function UserDashboard({ user, onLogout }) {
  const [apiKeys, setApiKeys] = useState([])
  const [newKeyName, setNewKeyName] = useState('')
  const [newSecret, setNewSecret] = useState(null)
  const [loading, setLoading] = useState(false)
  const [activeTab, setActiveTab] = useState('keys')

  const PLAN_LIMITS = {
    Free: '5,000',
    Premium: '50,000', 
    Pro: '300,000',
    Unlimited: '1,000,000'
  }

  useEffect(() => {
    fetchKeys()
  }, [])

  const fetchKeys = async () => {
  try {
    const token = localStorage.getItem('userToken')
    const res = await api.get('/api/auth/apikeys', {
      headers: { Authorization: `Bearer ${token}` }
    })
    setApiKeys(res.data.data)
  } catch (err) {
    console.error('fetchKeys error:', err.response?.data)
  }
 }
  const generateKey = async () => {
    if (!newKeyName) return alert('Please enter a key name')
    setLoading(true)
    try {
      const token = localStorage.getItem('userToken')
      const res = await api.post('/api/auth/apikeys', 
        { name: newKeyName },
        { headers: { Authorization: `Bearer ${token}` } }
      )
      setNewSecret(res.data.data)
      setNewKeyName('')
      fetchKeys()
    } catch (err) {
      alert(err.response?.data?.error || 'Error generating key')
    } finally {
      setLoading(false)
    }
  }

  const revokeKey = async (id) => {
    if (!confirm('Revoke this API key?')) return
    try {
      const token = localStorage.getItem('userToken')
      await api.delete(`/api/auth/apikeys/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      fetchKeys()
    } catch (err) {
      alert('Error revoking key')
    }
  }

  return (
    <div className="min-h-screen bg-slate-900">
      {/* Navbar */}
      <nav className="bg-slate-800 border-b border-slate-700 px-6 py-4 flex justify-between items-center">
        <h1 className="text-xl font-bold text-white">🏘️ Village API Portal</h1>
        <div className="flex items-center gap-4">
          <span className="text-slate-400 text-sm">{user.businessName}</span>
          <span className={`px-3 py-1 rounded-full text-xs font-medium ${
            user.planType === 'Free' ? 'bg-slate-600 text-slate-300' :
            user.planType === 'Premium' ? 'bg-blue-500/20 text-blue-400' :
            'bg-purple-500/20 text-purple-400'
          }`}>
            {user.planType}
          </span>
          <button
            onClick={onLogout}
            className="bg-red-600/20 text-red-400 px-4 py-2 rounded-lg text-sm hover:bg-red-600/40 transition-colors"
          >
            Logout
          </button>
        </div>
      </nav>

      <div className="p-6 max-w-5xl mx-auto space-y-6">
        {/* Status Banner */}
        {user.status === 'PENDING' && (
          <div className="bg-yellow-500/20 border border-yellow-500 text-yellow-400 px-6 py-4 rounded-xl">
            ⏳ Your account is pending admin approval. You'll be notified once approved.
          </div>
        )}

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
            <div className="text-slate-400 text-sm">Current Plan</div>
            <div className="text-2xl font-bold text-white mt-1">{user.planType}</div>
            <div className="text-slate-400 text-xs mt-1">{PLAN_LIMITS[user.planType]} requests/day</div>
          </div>
          <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
            <div className="text-slate-400 text-sm">Active API Keys</div>
            <div className="text-2xl font-bold text-white mt-1">
              {apiKeys.filter(k => k.status === 'Active').length}
            </div>
            <div className="text-slate-400 text-xs mt-1">Max 5 keys allowed</div>
          </div>
          <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
            <div className="text-slate-400 text-sm">Account Status</div>
            <div className={`text-2xl font-bold mt-1 ${
              user.status === 'ACTIVE' ? 'text-green-400' : 
              user.status === 'PENDING' ? 'text-yellow-400' : 'text-red-400'
            }`}>
              {user.status}
            </div>
            <div className="text-slate-400 text-xs mt-1">{user.email}</div>
          </div>
        </div>

        {/* API Key Management */}
        <div className="bg-slate-800 rounded-xl border border-slate-700">
          <div className="p-6 border-b border-slate-700">
            <h3 className="text-white font-semibold text-lg">API Key Management</h3>
            <p className="text-slate-400 text-sm mt-1">Generate and manage your API keys</p>
          </div>

          {/* New Key Secret Display */}
          {newSecret && (
            <div className="m-6 bg-green-500/10 border border-green-500 rounded-xl p-4">
              <div className="text-green-400 font-semibold mb-3">
                ✅ API Key Created — Save your secret now, it won't be shown again!
              </div>
              <div className="space-y-2">
                <div>
                  <span className="text-slate-400 text-xs">API Key:</span>
                  <div className="bg-slate-700 rounded px-3 py-2 text-white font-mono text-sm mt-1 break-all">
                    {newSecret.key}
                  </div>
                </div>
                <div>
                  <span className="text-slate-400 text-xs">API Secret (save this!):</span>
                  <div className="bg-slate-700 rounded px-3 py-2 text-yellow-400 font-mono text-sm mt-1 break-all">
                    {newSecret.secret}
                  </div>
                </div>
              </div>
              <button
                onClick={() => setNewSecret(null)}
                className="mt-3 text-slate-400 text-sm hover:text-white"
              >
                I've saved my secret ✓
              </button>
            </div>
          )}

          {/* Generate New Key */}
          {user.status === 'ACTIVE' && (
            <div className="p-6 border-b border-slate-700">
              <div className="flex gap-3">
                <input
                  type="text"
                  value={newKeyName}
                  onChange={e => setNewKeyName(e.target.value)}
                  placeholder="Key name (e.g. Production Server)"
                  className="flex-1 bg-slate-700 border border-slate-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-blue-500"
                />
                <button
                  onClick={generateKey}
                  disabled={loading}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg transition-colors disabled:opacity-50"
                >
                  {loading ? 'Generating...' : '+ Generate Key'}
                </button>
              </div>
            </div>
          )}

          {/* Keys Table */}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-700">
                  {['Name', 'API Key', 'Status', 'Created', 'Actions'].map(h => (
                    <th key={h} className="text-left text-slate-400 text-sm font-medium px-6 py-3">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {apiKeys.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center text-slate-400 py-8">
                      No API keys yet. Generate your first key above!
                    </td>
                  </tr>
                ) : (
                  apiKeys.map(key => (
                    <tr key={key.id} className="border-b border-slate-700/50 hover:bg-slate-700/30">
                      <td className="px-6 py-4 text-white font-medium">{key.name}</td>
                      <td className="px-6 py-4 text-slate-300 font-mono text-sm">
                        {key.key.substring(0, 12)}...
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 rounded text-xs ${
                          key.status === 'Active' 
                            ? 'bg-green-500/20 text-green-400' 
                            : 'bg-red-500/20 text-red-400'
                        }`}>
                          {key.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-slate-400 text-sm">
                        {new Date(key.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4">
                        {key.status === 'Active' && (
                          <button
                            onClick={() => revokeKey(key.id)}
                            className="bg-red-600/20 text-red-400 px-3 py-1 rounded text-xs hover:bg-red-600/40 transition-colors"
                          >
                            Revoke
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Quick Start Guide */}
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-6">
          <h3 className="text-white font-semibold text-lg mb-4">📚 Quick Start Guide</h3>
          <div className="space-y-4">
            <div>
              <div className="text-slate-400 text-sm mb-2">1. Search villages:</div>
              <div className="bg-slate-900 rounded-lg p-3 font-mono text-sm text-green-400">
                GET /v1/search?q=Mumbai
              </div>
            </div>
            <div>
              <div className="text-slate-400 text-sm mb-2">2. Autocomplete:</div>
              <div className="bg-slate-900 rounded-lg p-3 font-mono text-sm text-green-400">
                GET /v1/autocomplete?q=Man
              </div>
            </div>
            <div>
              <div className="text-slate-400 text-sm mb-2">3. Include headers:</div>
              <div className="bg-slate-900 rounded-lg p-3 font-mono text-sm text-blue-400">
                X-API-Key: your_api_key
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}