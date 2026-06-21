import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts'
import api from '../utils/api'

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6']

export default function Dashboard() {
  const [stats, setStats] = useState(null)
  const [users, setUsers] = useState([])
  const [activeTab, setActiveTab] = useState('overview')
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    fetchStats()
    fetchUsers()
  }, [])

  const fetchStats = async () => {
    try {
      const res = await api.get('/api/admin/stats')
      setStats(res.data.data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const fetchUsers = async () => {
    try {
      const res = await api.get('/api/admin/users')
      setUsers(res.data.data)
    } catch (err) {
      console.error(err)
    }
  }

  const approveUser = async (id) => {
    try {
      await api.patch(`/api/admin/users/${id}/approve`)
      fetchUsers()
    } catch (err) {
      alert('Error approving user')
    }
  }

  const suspendUser = async (id) => {
    try {
      await api.patch(`/api/admin/users/${id}/suspend`)
      fetchUsers()
    } catch (err) {
      alert('Error suspending user')
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    navigate('/login')
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900">
        <div className="text-white text-xl">Loading dashboard...</div>
      </div>
    )
  }

  // Chart data
  const planData = stats?.usersByPlan?.map(p => ({
    name: p.planType,
    value: p._count.planType
  })) || []

  const statsCards = [
    { label: 'Total Villages', value: stats?.villages?.toLocaleString(), color: 'blue', icon: '🏘️' },
    { label: 'Total States', value: stats?.states, color: 'green', icon: '🗺️' },
    { label: 'Total Districts', value: stats?.districts, color: 'yellow', icon: '📍' },
    { label: 'Sub-Districts', value: stats?.subdistricts, color: 'purple', icon: '📌' },
    { label: 'Total Users', value: stats?.users, color: 'pink', icon: '👥' },
    { label: 'Active API Keys', value: stats?.activeApiKeys, color: 'cyan', icon: '🔑' },
  ]

  return (
    <div className="min-h-screen bg-slate-900">
      {/* Navbar */}
      <nav className="bg-slate-800 border-b border-slate-700 px-6 py-4 flex justify-between items-center">
        <h1 className="text-xl font-bold text-white">🏘️ Village API — Admin</h1>
        <div className="flex gap-4">
          {['overview', 'users', 'data'].map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 rounded-lg capitalize text-sm font-medium transition-colors ${
                activeTab === tab 
                  ? 'bg-blue-600 text-white' 
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {tab}
            </button>
          ))}
          <button
            onClick={handleLogout}
            className="px-4 py-2 bg-red-600/20 text-red-400 rounded-lg text-sm hover:bg-red-600/40 transition-colors"
          >
            Logout
          </button>
        </div>
      </nav>

      <div className="p-6">
        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Stats Cards */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              {statsCards.map((card, i) => (
                <div key={i} className="bg-slate-800 rounded-xl p-4 border border-slate-700">
                  <div className="text-2xl mb-2">{card.icon}</div>
                  <div className="text-2xl font-bold text-white">{card.value}</div>
                  <div className="text-slate-400 text-xs mt-1">{card.label}</div>
                </div>
              ))}
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Users by Plan Pie Chart */}
              <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
                <h3 className="text-white font-semibold mb-4">Users by Plan</h3>
                <ResponsiveContainer width="100%" height={250}>
                  <PieChart>
                    <Pie
                      data={planData}
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      dataKey="value"
                      label={({ name, value }) => `${name}: ${value}`}
                    >
                      {planData.map((_, index) => (
                        <Cell key={index} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              {/* Data Coverage Bar Chart */}
              <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
                <h3 className="text-white font-semibold mb-4">Data Coverage</h3>
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={[
                    { name: 'States', count: stats?.states },
                    { name: 'Districts', count: stats?.districts },
                    { name: 'Sub-Districts', count: stats?.subdistricts },
                  ]}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis dataKey="name" stroke="#94a3b8" />
                    <YAxis stroke="#94a3b8" />
                    <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: 'none' }} />
                    <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {/* Users Tab */}
        {activeTab === 'users' && (
          <div className="bg-slate-800 rounded-xl border border-slate-700">
            <div className="p-6 border-b border-slate-700">
              <h3 className="text-white font-semibold text-lg">User Management</h3>
              <p className="text-slate-400 text-sm mt-1">Approve, suspend, or manage B2B users</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-700">
                    {['Business', 'Email', 'Plan', 'Status', 'API Keys', 'Actions'].map(h => (
                      <th key={h} className="text-left text-slate-400 text-sm font-medium px-6 py-3">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {users.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center text-slate-400 py-8">No users registered yet</td>
                    </tr>
                  ) : (
                    users.map(user => (
                      <tr key={user.id} className="border-b border-slate-700/50 hover:bg-slate-700/30">
                        <td className="px-6 py-4 text-white font-medium">{user.businessName}</td>
                        <td className="px-6 py-4 text-slate-300">{user.email}</td>
                        <td className="px-6 py-4">
                          <span className="bg-blue-500/20 text-blue-400 px-2 py-1 rounded text-xs">
                            {user.planType}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`px-2 py-1 rounded text-xs ${
                            user.status === 'ACTIVE' ? 'bg-green-500/20 text-green-400' :
                            user.status === 'PENDING' ? 'bg-yellow-500/20 text-yellow-400' :
                            'bg-red-500/20 text-red-400'
                          }`}>
                            {user.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-slate-300">{user._count.apiKeys}</td>
                        <td className="px-6 py-4 flex gap-2">
                          {user.status === 'PENDING' && (
                            <button
                              onClick={() => approveUser(user.id)}
                              className="bg-green-600/20 text-green-400 px-3 py-1 rounded text-xs hover:bg-green-600/40 transition-colors"
                            >
                              Approve
                            </button>
                          )}
                          {user.status === 'ACTIVE' && (
                            <button
                              onClick={() => suspendUser(user.id)}
                              className="bg-red-600/20 text-red-400 px-3 py-1 rounded text-xs hover:bg-red-600/40 transition-colors"
                            >
                              Suspend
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
        )}

        {/* Data Tab */}
        {activeTab === 'data' && (
          <DataBrowser />
        )}
      </div>
    </div>
  )
}

function DataBrowser() {
  const [states, setStates] = useState([])
  const [villages, setVillages] = useState([])
  const [selectedState, setSelectedState] = useState('')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    api.get('/api/admin/states').then(res => setStates(res.data.data))
  }, [])

  const searchVillages = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (search) params.append('q', search)
      if (selectedState) params.append('stateId', selectedState)
      const res = await api.get(`/api/admin/villages?${params}&limit=100`)
      setVillages(res.data.data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
        <h3 className="text-white font-semibold mb-4">Village Data Browser</h3>
        <div className="flex gap-4">
          <select
            value={selectedState}
            onChange={e => setSelectedState(e.target.value)}
            className="bg-slate-700 border border-slate-600 text-white rounded-lg px-4 py-2 flex-1"
          >
            <option value="">All States</option>
            {states.map(s => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search village name..."
            className="bg-slate-700 border border-slate-600 text-white rounded-lg px-4 py-2 flex-1"
          />
          <button
            onClick={searchVillages}
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg transition-colors"
          >
            Search
          </button>
        </div>
      </div>

      {villages.length > 0 && (
        <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
          <div className="p-4 border-b border-slate-700">
            <span className="text-slate-400 text-sm">Showing {villages.length} villages</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-700">
                  {['Village', 'Sub-District', 'District', 'State', 'Code'].map(h => (
                    <th key={h} className="text-left text-slate-400 text-sm px-6 py-3">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {villages.map(v => (
                  <tr key={v.id} className="border-b border-slate-700/50 hover:bg-slate-700/30">
                    <td className="px-6 py-3 text-white">{v.name}</td>
                    <td className="px-6 py-3 text-slate-300">{v.subDistrict?.name}</td>
                    <td className="px-6 py-3 text-slate-300">{v.subDistrict?.district?.name}</td>
                    <td className="px-6 py-3 text-slate-300">{v.subDistrict?.district?.state?.name}</td>
                    <td className="px-6 py-3 text-slate-400 text-xs">{v.code}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}