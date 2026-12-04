import { useState, useEffect, useCallback } from 'react'
import { Check, X, Store, RefreshCw, Edit, Trash2, Eye, X as XIcon } from 'lucide-react'
import api, { BASE_URL } from '../services/api'

const resolveImageUrl = (url) => {
  if (!url) return null
  if (url.startsWith('http') || url.startsWith('data:')) return url
  return `${BASE_URL}${url.startsWith('/') ? '' : '/'}${url}`
}

const STATUS_STYLES = {
  pending: { bg: '#fef3c7', color: '#92400e', label: 'Pending' },
  active: { bg: '#dcfce7', color: '#166534', label: 'Active' },
  suspended: { bg: '#fee2e2', color: '#991b1b', label: 'Suspended' }
}

const TYPE_STYLES = {
  creator: { bg: '#ede9fe', color: '#6d28d9', label: 'Creator' },
  business: { bg: '#dbeafe', color: '#1d4ed8', label: 'Business' }
}

const LISTING_STATUS_STYLES = {
  pending: { bg: '#fef3c7', color: '#92400e' },
  published: { bg: '#dcfce7', color: '#166534' },
  promoted: { bg: '#dbeafe', color: '#1d4ed8' },
  rejected: { bg: '#fee2e2', color: '#991b1b' },
  draft: { bg: '#e5e7eb', color: '#374151' },
  archived: { bg: '#e5e7eb', color: '#6b7280' }
}

const STATUS_FILTERS = ['pending', 'active', 'suspended', 'all']
const TYPE_FILTERS = ['all', 'creator', 'business']

const inputStyle = {
  width: '100%', padding: '8px 12px', fontSize: '13px',
  background: 'var(--bg-secondary)', border: '1px solid var(--border-color)',
  borderRadius: '10px', outline: 'none', color: 'var(--text-primary)',
  boxSizing: 'border-box'
}

const labelStyle = { display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }

const modalOverlay = {
  position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)',
  display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '16px'
}
const modalBox = {
  background: 'var(--bg-primary)', borderRadius: '16px', maxWidth: '720px', width: '100%',
  maxHeight: '90vh', overflow: 'auto', padding: '24px',
  border: '1px solid var(--border-color)'
}

export default function Stores() {
  const [stores, setStores] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('all')
  const [typeFilter, setTypeFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [updating, setUpdating] = useState(null)
  const [error, setError] = useState('')
  const [detail, setDetail] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [editStore, setEditStore] = useState(null)
  const [editForm, setEditForm] = useState({})
  const [saving, setSaving] = useState(false)
  const [view, setView] = useState('stores') // 'stores' | 'businesses' | 'creators'
  const [businesses, setBusinesses] = useState([])
  const [bizLoading, setBizLoading] = useState(false)
  const [bizSearch, setBizSearch] = useState('')
  const [bizActiveFilter, setBizActiveFilter] = useState('all')
  const [bizUpdating, setBizUpdating] = useState(null)
  const [creators, setCreators] = useState([])
  const [creatorLoading, setCreatorLoading] = useState(false)
  const [creatorSearch, setCreatorSearch] = useState('')
  const [creatorActiveFilter, setCreatorActiveFilter] = useState('all')
  const [creatorUpdating, setCreatorUpdating] = useState(null)

  const fetchStores = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams()
      if (statusFilter !== 'all') params.set('status', statusFilter)
      if (typeFilter !== 'all') params.set('seller_type', typeFilter)
      if (search.trim()) params.set('search', search.trim())
      const data = await api.get(`/stores?${params.toString()}`, true)
      setStores(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err.message || 'Failed to load stores')
    } finally {
      setLoading(false)
    }
  }, [statusFilter, typeFilter, search])

  const fetchBusinesses = useCallback(async () => {
    setBizLoading(true)
    setError('')
    try {
      const params = new URLSearchParams()
      if (bizSearch.trim()) params.set('search', bizSearch.trim())
      if (bizActiveFilter !== 'all') params.set('active', bizActiveFilter)
      const data = await api.get(`/stores/businesses?${params.toString()}`, true)
      setBusinesses(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err.message || 'Failed to load businesses')
    } finally {
      setBizLoading(false)
    }
  }, [bizSearch, bizActiveFilter])

  useEffect(() => {
    if (view !== 'businesses') return
    const t = setTimeout(fetchBusinesses, bizSearch ? 350 : 0)
    return () => clearTimeout(t)
  }, [fetchBusinesses, bizSearch, view])

  const toggleBusinessActive = async (biz) => {
    setBizUpdating(biz.user_id)
    try {
      await api.put(`/stores/businesses/${biz.user_id}/status`, { active: !biz.business_active })
      await fetchBusinesses()
    } catch (err) {
      setError(err.message || 'Failed to update business')
    } finally {
      setBizUpdating(null)
    }
  }

  const fetchCreators = useCallback(async () => {
    setCreatorLoading(true)
    setError('')
    try {
      const params = new URLSearchParams()
      if (creatorSearch.trim()) params.set('search', creatorSearch.trim())
      if (creatorActiveFilter !== 'all') params.set('active', creatorActiveFilter)
      const data = await api.get(`/stores/creators?${params.toString()}`, true)
      setCreators(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err.message || 'Failed to load creators')
    } finally {
      setCreatorLoading(false)
    }
  }, [creatorSearch, creatorActiveFilter])

  useEffect(() => {
    if (view !== 'creators') return
    const t = setTimeout(fetchCreators, creatorSearch ? 350 : 0)
    return () => clearTimeout(t)
  }, [fetchCreators, creatorSearch, view])

  const toggleCreatorActive = async (creator) => {
    setCreatorUpdating(creator.user_id)
    try {
      await api.put(`/stores/creators/${creator.user_id}/status`, { active: !creator.creator_active })
      await fetchCreators()
    } catch (err) {
      setError(err.message || 'Failed to update creator')
    } finally {
      setCreatorUpdating(null)
    }
  }

  useEffect(() => {
    const t = setTimeout(fetchStores, search ? 350 : 0)
    return () => clearTimeout(t)
  }, [fetchStores, search])

  const setStatus = async (store, status) => {
    setUpdating(store.id)
    try {
      await api.put(`/stores/${store.id}/status`, { status })
      await fetchStores()
    } catch (err) {
      setError(err.message || 'Failed to update store')
    } finally {
      setUpdating(null)
    }
  }

  const openDetail = async (store) => {
    setDetailLoading(true)
    setDetail({ ...store, _loading: true })
    try {
      const data = await api.get(`/stores/${store.id}`, true)
      setDetail(data)
    } catch (err) {
      setError(err.message || 'Failed to load store details')
      setDetail(null)
    } finally {
      setDetailLoading(false)
    }
  }

  const openEdit = (store) => {
    setEditStore(store)
    setEditForm({
      name: store.name || '',
      slug: store.slug || '',
      seller_type: store.seller_type || 'creator',
      category: store.category || '',
      description: store.description || '',
      email: store.email || '',
      phone: store.phone || '',
      whatsapp: store.whatsapp || '',
      website: store.website || '',
      social_media: store.social_media || '',
      logo_url: store.logo_url || '',
      cover_url: store.cover_url || '',
      location: store.location || '',
      status: store.status || 'pending'
    })
  }

  const saveEdit = async () => {
    setSaving(true)
    setError('')
    try {
      await api.put(`/stores/${editStore.id}`, editForm)
      setEditStore(null)
      await fetchStores()
      if (detail && detail.id === editStore.id) openDetail(editStore)
    } catch (err) {
      setError(err.message || 'Failed to update store')
    } finally {
      setSaving(false)
    }
  }

  const deleteStore = async (store) => {
    if (!confirm(`Delete "${store.name}"? The owner's listings will be archived.`)) return
    setUpdating(store.id)
    try {
      await api.delete(`/stores/${store.id}`)
      setDetail(null)
      await fetchStores()
    } catch (err) {
      setError(err.message || 'Failed to delete store')
    } finally {
      setUpdating(null)
    }
  }

  const counts = stores.reduce((acc, s) => {
    acc[s.status] = (acc[s.status] || 0) + 1
    return acc
  }, {})

  const btn = (bg, color) => ({
    display: 'inline-flex', alignItems: 'center', gap: '4px',
    padding: '5px 10px', borderRadius: '8px', border: 'none', cursor: 'pointer',
    fontSize: '12px', fontWeight: 600, background: bg, color
  })

  const ownerName = (s) => {
    const name = [s.first_name, s.last_name].filter(Boolean).join(' ')
    return name || s.username || s.user_email || `User #${s.user_id}`
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 'bold', color: 'var(--text-primary)' }}>Stores</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '2px', fontSize: '13px' }}>
            Manage creator and business storefronts in the marketplace
          </p>
        </div>
        <button onClick={view === 'stores' ? fetchStores : view === 'businesses' ? fetchBusinesses : fetchCreators} style={btn('var(--bg-secondary)', 'var(--text-primary)')}>
          <RefreshCw style={{ width: 13, height: 13 }} /> Refresh
        </button>
      </div>

      {/* View tabs */}
      <div style={{ display: 'flex', gap: '8px' }}>
        {[['stores', 'Storefronts'], ['businesses', 'Registered Businesses'], ['creators', 'Creators']].map(([key, label]) => (
          <button
            key={key}
            onClick={() => setView(key)}
            style={{
              padding: '8px 16px', borderRadius: '10px', fontSize: '13px', fontWeight: 600, cursor: 'pointer',
              border: '1px solid var(--border-color)',
              background: view === key ? '#7c3aed' : 'var(--bg-secondary)',
              color: view === key ? '#fff' : 'var(--text-primary)'
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {view === 'businesses' ? (
        <>
          {/* Business filters */}
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <input
              type="text"
              placeholder="Search business name, owner, category, location..."
              value={bizSearch}
              onChange={(e) => setBizSearch(e.target.value)}
              style={{
                flex: '1 1 240px', padding: '8px 12px', fontSize: '13px',
                background: 'var(--bg-secondary)', border: '1px solid var(--border-color)',
                borderRadius: '10px', outline: 'none', color: 'var(--text-primary)'
              }}
            />
            <select value={bizActiveFilter} onChange={(e) => setBizActiveFilter(e.target.value)} style={{ padding: '8px 12px', fontSize: '13px', borderRadius: '10px', border: '1px solid var(--border-color)', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}>
              <option value="all">All businesses</option>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>
          </div>

          {bizLoading ? (
            <p style={{ color: 'var(--text-secondary)', padding: '24px 0' }}>Loading businesses...</p>
          ) : businesses.length === 0 ? (
            <div style={{ padding: '48px', textAlign: 'center', color: 'var(--text-secondary)', background: 'var(--bg-secondary)', borderRadius: '16px' }}>
              <Store style={{ width: 32, height: 32, margin: '0 auto 12px', opacity: 0.4 }} />
              No registered businesses found.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {businesses.map((b) => {
                const bizName = b.business_name || b.store_name || ownerName(b)
                const logo = resolveImageUrl(b.business_logo)
                return (
                  <div key={b.user_id} style={{
                    display: 'flex', alignItems: 'center', gap: '14px',
                    background: 'color-mix(in srgb, var(--bg-primary) 95%, transparent)',
                    border: '1px solid var(--border-color)', borderRadius: '14px',
                    padding: '12px 14px', flexWrap: 'wrap'
                  }}>
                    <div style={{
                      width: '52px', height: '52px', borderRadius: '10px', flexShrink: 0,
                      background: logo ? `url(${logo}) center/cover` : 'var(--bg-secondary)',
                      border: '1px solid var(--border-color)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center'
                    }}>
                      {!logo && <Store style={{ width: 20, height: 20, color: 'var(--text-secondary)', opacity: 0.5 }} />}
                    </div>
                    <div style={{ flex: '1 1 240px', minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: 600, fontSize: '14px', color: 'var(--text-primary)' }}>{bizName}</span>
                        <span style={{ fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', padding: '2px 7px', borderRadius: '99px', background: '#dbeafe', color: '#1d4ed8' }}>Business</span>
                        <span style={{ fontSize: '10px', fontWeight: 700, padding: '2px 8px', borderRadius: '99px', background: b.business_active ? '#dcfce7' : '#e5e7eb', color: b.business_active ? '#166534' : '#6b7280' }}>
                          {b.business_active ? 'Active' : 'Inactive'}
                        </span>
                        {b.store_id && (
                          <span style={{ fontSize: '10px', fontWeight: 700, padding: '2px 8px', borderRadius: '99px', background: (STATUS_STYLES[b.store_status] || STATUS_STYLES.pending).bg, color: (STATUS_STYLES[b.store_status] || STATUS_STYLES.pending).color }}>
                            Store: {(STATUS_STYLES[b.store_status] || STATUS_STYLES.pending).label}
                          </span>
                        )}
                        {!b.store_id && (
                          <span style={{ fontSize: '10px', fontWeight: 700, padding: '2px 8px', borderRadius: '99px', background: '#fef3c7', color: '#92400e' }}>No storefront</span>
                        )}
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '3px' }}>
                        {ownerName(b)}{b.user_email ? ` (${b.user_email})` : ''}
                        {b.business_category ? ` • ${b.business_category}` : ''}
                        {b.business_location ? ` • ${b.business_location}` : ''}
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                        {b.business_email || b.user_email || ''}{b.business_phone ? ` • ${b.business_phone}` : ''}
                        {b.listings_count ? ` • ${b.listings_count} listing${b.listings_count === 1 ? '' : 's'}` : ''}
                        {' '}• Registered {new Date(b.user_created_at).toLocaleDateString()}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      {b.store_id && (
                        <button onClick={() => openDetail({ id: b.store_id, name: b.store_name || bizName })} style={btn('var(--bg-secondary)', 'var(--text-primary)')}>
                          <Eye style={{ width: 12, height: 12 }} /> Store
                        </button>
                      )}
                      <button
                        disabled={bizUpdating === b.user_id}
                        onClick={() => toggleBusinessActive(b)}
                        style={btn(b.business_active ? '#dc2626' : '#16a34a', '#fff')}
                      >
                        {b.business_active ? <X style={{ width: 12, height: 12 }} /> : <Check style={{ width: 12, height: 12 }} />}
                        {b.business_active ? 'Deactivate' : 'Activate'}
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </>
      ) : view === 'creators' ? (
        <>
          {/* Creator filters */}
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <input
              type="text"
              placeholder="Search creator name, title, location..."
              value={creatorSearch}
              onChange={(e) => setCreatorSearch(e.target.value)}
              style={{
                flex: '1 1 240px', padding: '8px 12px', fontSize: '13px',
                background: 'var(--bg-secondary)', border: '1px solid var(--border-color)',
                borderRadius: '10px', outline: 'none', color: 'var(--text-primary)'
              }}
            />
            <select value={creatorActiveFilter} onChange={(e) => setCreatorActiveFilter(e.target.value)} style={{ padding: '8px 12px', fontSize: '13px', borderRadius: '10px', border: '1px solid var(--border-color)', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}>
              <option value="all">All creators</option>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>
          </div>

          {creatorLoading ? (
            <p style={{ color: 'var(--text-secondary)', padding: '24px 0' }}>Loading creators...</p>
          ) : creators.length === 0 ? (
            <div style={{ padding: '48px', textAlign: 'center', color: 'var(--text-secondary)', background: 'var(--bg-secondary)', borderRadius: '16px' }}>
              <Store style={{ width: 32, height: 32, margin: '0 auto 12px', opacity: 0.4 }} />
              No registered creators found.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {creators.map((c) => {
                const creatorName = c.creator_name || c.store_name || ownerName(c)
                const photo = resolveImageUrl(c.creator_photo)
                return (
                  <div key={c.user_id} style={{
                    display: 'flex', alignItems: 'center', gap: '14px',
                    background: 'color-mix(in srgb, var(--bg-primary) 95%, transparent)',
                    border: '1px solid var(--border-color)', borderRadius: '14px',
                    padding: '12px 14px', flexWrap: 'wrap'
                  }}>
                    <div style={{
                      width: '52px', height: '52px', borderRadius: '50%', flexShrink: 0,
                      background: photo ? `url(${photo}) center/cover` : 'var(--bg-secondary)',
                      border: '1px solid var(--border-color)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center'
                    }}>
                      {!photo && <Store style={{ width: 20, height: 20, color: 'var(--text-secondary)', opacity: 0.5 }} />}
                    </div>
                    <div style={{ flex: '1 1 240px', minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: 600, fontSize: '14px', color: 'var(--text-primary)' }}>{creatorName}</span>
                        <span style={{ fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', padding: '2px 7px', borderRadius: '99px', background: '#ede9fe', color: '#6d28d9' }}>Creator</span>
                        <span style={{ fontSize: '10px', fontWeight: 700, padding: '2px 8px', borderRadius: '99px', background: c.creator_active ? '#dcfce7' : '#e5e7eb', color: c.creator_active ? '#166534' : '#6b7280' }}>
                          {c.creator_active ? 'Active' : 'Inactive'}
                        </span>
                        {c.store_id && (
                          <span style={{ fontSize: '10px', fontWeight: 700, padding: '2px 8px', borderRadius: '99px', background: (STATUS_STYLES[c.store_status] || STATUS_STYLES.pending).bg, color: (STATUS_STYLES[c.store_status] || STATUS_STYLES.pending).color }}>
                            Store: {(STATUS_STYLES[c.store_status] || STATUS_STYLES.pending).label}
                          </span>
                        )}
                        {!c.store_id && (
                          <span style={{ fontSize: '10px', fontWeight: 700, padding: '2px 8px', borderRadius: '99px', background: '#fef3c7', color: '#92400e' }}>No storefront</span>
                        )}
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '3px' }}>
                        {c.creator_title || ownerName(c)}{c.user_email ? ` (${c.user_email})` : ''}
                        {c.creator_expertise ? ` • ${c.creator_expertise}` : ''}
                        {c.creator_location ? ` • ${c.creator_location}` : ''}
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                        {c.creator_skills ? `${String(c.creator_skills).slice(0, 80)}${String(c.creator_skills).length > 80 ? '…' : ''}` : ''}
                        {c.creator_website ? ` • ${c.creator_website}` : ''}
                        {' '}• Registered {new Date(c.user_created_at).toLocaleDateString()}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      {c.store_id && (
                        <button onClick={() => openDetail({ id: c.store_id, name: c.store_name || creatorName })} style={btn('var(--bg-secondary)', 'var(--text-primary)')}>
                          <Eye style={{ width: 12, height: 12 }} /> Store
                        </button>
                      )}
                      <button
                        disabled={creatorUpdating === c.user_id}
                        onClick={() => toggleCreatorActive(c)}
                        style={btn(c.creator_active ? '#dc2626' : '#16a34a', '#fff')}
                      >
                        {c.creator_active ? <X style={{ width: 12, height: 12 }} /> : <Check style={{ width: 12, height: 12 }} />}
                        {c.creator_active ? 'Deactivate' : 'Activate'}
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </>
      ) : (
        <>
      {/* Filters */}
      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
        <input
          type="text"
          placeholder="Search name, owner, category, location..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{
            flex: '1 1 240px', padding: '8px 12px', fontSize: '13px',
            background: 'var(--bg-secondary)', border: '1px solid var(--border-color)',
            borderRadius: '10px', outline: 'none', color: 'var(--text-primary)'
          }}
        />
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} style={{ padding: '8px 12px', fontSize: '13px', borderRadius: '10px', border: '1px solid var(--border-color)', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}>
          {TYPE_FILTERS.map(t => <option key={t} value={t}>{t === 'all' ? 'All types' : t[0].toUpperCase() + t.slice(1) + 's'}</option>)}
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ padding: '8px 12px', fontSize: '13px', borderRadius: '10px', border: '1px solid var(--border-color)', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}>
          {STATUS_FILTERS.map(s => <option key={s} value={s}>{s === 'all' ? 'All statuses' : s[0].toUpperCase() + s.slice(1)}</option>)}
        </select>
      </div>

      {error && <p style={{ color: '#dc2626', fontSize: '13px' }}>{error}</p>}

      {counts.pending > 0 && statusFilter !== 'pending' && (
        <button onClick={() => setStatusFilter('pending')} style={{ ...btn('#fef3c7', '#92400e'), alignSelf: 'flex-start' }}>
          {counts.pending} store{counts.pending > 1 ? 's' : ''} awaiting approval — view pending
        </button>
      )}

      {loading ? (
        <p style={{ color: 'var(--text-secondary)', padding: '24px 0' }}>Loading stores...</p>
      ) : stores.length === 0 ? (
        <div style={{ padding: '48px', textAlign: 'center', color: 'var(--text-secondary)', background: 'var(--bg-secondary)', borderRadius: '16px' }}>
          <Store style={{ width: 32, height: 32, margin: '0 auto 12px', opacity: 0.4 }} />
          No stores found{statusFilter !== 'all' ? ` with status "${statusFilter}"` : ''}.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {stores.map((s) => {
            const st = STATUS_STYLES[s.status] || STATUS_STYLES.pending
            const tp = TYPE_STYLES[s.seller_type] || TYPE_STYLES.creator
            return (
              <div key={s.id} style={{
                display: 'flex', alignItems: 'center', gap: '14px',
                background: 'color-mix(in srgb, var(--bg-primary) 95%, transparent)',
                border: '1px solid var(--border-color)', borderRadius: '14px',
                padding: '12px 14px', flexWrap: 'wrap'
              }}>
                <div style={{
                  width: '52px', height: '52px', borderRadius: '10px', flexShrink: 0,
                  background: s.logo_url ? `url(${resolveImageUrl(s.logo_url)}) center/cover` : 'var(--bg-secondary)',
                  border: '1px solid var(--border-color)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}>
                  {!s.logo_url && <Store style={{ width: 20, height: 20, color: 'var(--text-secondary)', opacity: 0.5 }} />}
                </div>
                <div style={{ flex: '1 1 240px', minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: 600, fontSize: '14px', color: 'var(--text-primary)' }}>{s.name}</span>
                    <span style={{ fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', padding: '2px 7px', borderRadius: '99px', background: tp.bg, color: tp.color }}>
                      {tp.label}
                    </span>
                    <span style={{ fontSize: '10px', fontWeight: 700, padding: '2px 8px', borderRadius: '99px', background: st.bg, color: st.color }}>
                      {st.label}
                    </span>
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '3px' }}>
                    {ownerName(s)}{s.user_email && s.username ? ` (${s.user_email})` : ''}
                    {s.category ? ` • ${s.category}` : ''}{s.location ? ` • ${s.location}` : ''}
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                    {s.listings_count || 0} listing{s.listings_count === 1 ? '' : 's'} ({s.published_listings || 0} published)
                    {s.email ? ` • ${s.email}` : ''} • {new Date(s.created_at).toLocaleDateString()}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button disabled={detailLoading && detail?.id === s.id} onClick={() => openDetail(s)} style={btn('var(--bg-secondary)', 'var(--text-primary)')}>
                    <Eye style={{ width: 12, height: 12 }} /> Details
                  </button>
                  {s.status === 'pending' && (
                    <button disabled={updating === s.id} onClick={() => setStatus(s, 'active')} style={btn('#16a34a', '#fff')}>
                      <Check style={{ width: 12, height: 12 }} /> Approve
                    </button>
                  )}
                  {s.status === 'active' && (
                    <button disabled={updating === s.id} onClick={() => setStatus(s, 'suspended')} style={btn('#dc2626', '#fff')}>
                      <X style={{ width: 12, height: 12 }} /> Suspend
                    </button>
                  )}
                  {s.status === 'suspended' && (
                    <button disabled={updating === s.id} onClick={() => setStatus(s, 'active')} style={btn('#16a34a', '#fff')}>
                      <Check style={{ width: 12, height: 12 }} /> Reactivate
                    </button>
                  )}
                  <button onClick={() => openEdit(s)} style={btn('var(--bg-secondary)', 'var(--text-primary)')}>
                    <Edit style={{ width: 12, height: 12 }} /> Edit
                  </button>
                  <button disabled={updating === s.id} onClick={() => deleteStore(s)} style={btn('#fee2e2', '#991b1b')}>
                    <Trash2 style={{ width: 12, height: 12 }} />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
        </>
      )}

      {/* Detail modal */}
      {detail && (
        <div style={modalOverlay} onClick={() => setDetail(null)}>
          <div style={modalBox} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
              <div>
                <h2 style={{ fontSize: '18px', fontWeight: 'bold', color: 'var(--text-primary)' }}>{detail.name}</h2>
                <div style={{ display: 'flex', gap: '6px', marginTop: '6px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', padding: '2px 7px', borderRadius: '99px', background: (TYPE_STYLES[detail.seller_type] || TYPE_STYLES.creator).bg, color: (TYPE_STYLES[detail.seller_type] || TYPE_STYLES.creator).color }}>
                    {(TYPE_STYLES[detail.seller_type] || TYPE_STYLES.creator).label}
                  </span>
                  <span style={{ fontSize: '10px', fontWeight: 700, padding: '2px 8px', borderRadius: '99px', background: (STATUS_STYLES[detail.status] || STATUS_STYLES.pending).bg, color: (STATUS_STYLES[detail.status] || STATUS_STYLES.pending).color }}>
                    {(STATUS_STYLES[detail.status] || STATUS_STYLES.pending).label}
                  </span>
                </div>
              </div>
              <button onClick={() => setDetail(null)} style={{ padding: '6px', background: 'var(--bg-secondary)', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>
                <XIcon style={{ width: '16px', height: '16px', color: 'var(--text-secondary)' }} />
              </button>
            </div>

            {detail._loading || detailLoading ? (
              <p style={{ color: 'var(--text-secondary)', padding: '24px 0' }}>Loading details...</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {/* Store info */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px', fontSize: '13px' }}>
                  <div><span style={{ color: 'var(--text-secondary)' }}>Category:</span> <span style={{ color: 'var(--text-primary)' }}>{detail.category || '—'}</span></div>
                  <div><span style={{ color: 'var(--text-secondary)' }}>Location:</span> <span style={{ color: 'var(--text-primary)' }}>{detail.location || '—'}</span></div>
                  <div><span style={{ color: 'var(--text-secondary)' }}>Email:</span> <span style={{ color: 'var(--text-primary)' }}>{detail.email || '—'}</span></div>
                  <div><span style={{ color: 'var(--text-secondary)' }}>Phone:</span> <span style={{ color: 'var(--text-primary)' }}>{detail.phone || detail.whatsapp || '—'}</span></div>
                  <div><span style={{ color: 'var(--text-secondary)' }}>Website:</span> <span style={{ color: 'var(--text-primary)' }}>{detail.website || detail.social_media || '—'}</span></div>
                  <div><span style={{ color: 'var(--text-secondary)' }}>Joined:</span> <span style={{ color: 'var(--text-primary)' }}>{new Date(detail.created_at).toLocaleDateString()}</span></div>
                </div>
                {(detail.cover_url || detail.logo_url) && (
                  <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                    {detail.cover_url && (
                      <img src={resolveImageUrl(detail.cover_url)} alt="cover" style={{ width: '100%', maxHeight: '140px', borderRadius: '12px', objectFit: 'cover', flex: '1 1 auto' }} />
                    )}
                    {detail.logo_url && (
                      <img src={resolveImageUrl(detail.logo_url)} alt="logo" style={{ width: '64px', height: '64px', borderRadius: '12px', objectFit: 'cover', border: '1px solid var(--border-color)', flexShrink: 0 }} />
                    )}
                  </div>
                )}
                {detail.description && <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>{detail.description}</p>}

                {/* Owner */}
                <div style={{ background: 'var(--bg-secondary)', borderRadius: '12px', padding: '14px' }}>
                  <h3 style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px' }}>Owner</h3>
                  <div style={{ fontSize: '13px', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '3px' }}>
                    <span>{ownerName(detail)} {detail.user_verified ? '✓ verified' : ''}</span>
                    {detail.user_email && <span>{detail.user_email}</span>}
                    {detail.user_phone && <span>{detail.user_phone}{detail.user_country ? ` • ${detail.user_country}` : ''}</span>}
                    {detail.user_bio && <span style={{ marginTop: '4px' }}>{detail.user_bio.slice(0, 200)}{detail.user_bio.length > 200 ? '…' : ''}</span>}
                  </div>
                </div>

                {/* Stats */}
                {(detail.orderStats?.length > 0 || detail.inquiryStats?.length > 0) && (
                  <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                    {(detail.orderStats || []).map((o) => (
                      <span key={o.status} style={{ fontSize: '12px', padding: '4px 10px', borderRadius: '99px', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}>
                        Orders {o.status}: {o.count} ({Number(o.total).toLocaleString()})
                      </span>
                    ))}
                    {(detail.inquiryStats || []).map((i) => (
                      <span key={i.status} style={{ fontSize: '12px', padding: '4px 10px', borderRadius: '99px', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}>
                        Inquiries {i.status}: {i.count}
                      </span>
                    ))}
                  </div>
                )}

                {/* Listings */}
                <div>
                  <h3 style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px' }}>
                    Listings ({detail.listings?.length || 0})
                  </h3>
                  {!detail.listings || detail.listings.length === 0 ? (
                    <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>No listings yet.</p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      {detail.listings.map((l) => {
                        const ls = LISTING_STATUS_STYLES[l.status] || LISTING_STATUS_STYLES.draft
                        return (
                          <div key={l.id} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '8px 10px', borderRadius: '10px', border: '1px solid var(--border-color)', fontSize: '12px' }}>
                            <span style={{ flex: '1 1 auto', fontWeight: 600, color: 'var(--text-primary)', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{l.title}</span>
                            <span style={{ color: 'var(--text-secondary)' }}>{l.listing_type}</span>
                            <span style={{ color: 'var(--text-secondary)' }}>{l.currency || 'KES'} {Number(l.sale_price ?? l.price ?? 0).toLocaleString()}</span>
                            <span style={{ fontSize: '10px', fontWeight: 700, padding: '2px 8px', borderRadius: '99px', background: ls.bg, color: ls.color }}>{l.status}</span>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                  <button onClick={() => deleteStore(detail)} style={btn('#fee2e2', '#991b1b')}>
                    <Trash2 style={{ width: 12, height: 12 }} /> Delete Store
                  </button>
                  <button onClick={() => { setDetail(null); openEdit(detail) }} style={btn('var(--bg-secondary)', 'var(--text-primary)')}>
                    <Edit style={{ width: 12, height: 12 }} /> Edit Store
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Edit modal */}
      {editStore && (
        <div style={modalOverlay} onClick={() => setEditStore(null)}>
          <div style={modalBox} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 'bold', color: 'var(--text-primary)' }}>Edit Store — {editStore.name}</h2>
              <button onClick={() => setEditStore(null)} style={{ padding: '6px', background: 'var(--bg-secondary)', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>
                <XIcon style={{ width: '16px', height: '16px', color: 'var(--text-secondary)' }} />
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
              {[
                ['name', 'Store Name'], ['slug', 'Slug'], ['category', 'Category'],
                ['location', 'Location'], ['email', 'Email'], ['phone', 'Phone'],
                ['whatsapp', 'WhatsApp'], ['website', 'Website'], ['social_media', 'Social Media'],
                ['logo_url', 'Logo URL'], ['cover_url', 'Cover URL']
              ].map(([key, label]) => (
                <div key={key}>
                  <label style={labelStyle}>{label}</label>
                  <input style={inputStyle} value={editForm[key] || ''} onChange={(e) => setEditForm({ ...editForm, [key]: e.target.value })} />
                </div>
              ))}
              <div>
                <label style={labelStyle}>Seller Type</label>
                <select style={inputStyle} value={editForm.seller_type} onChange={(e) => setEditForm({ ...editForm, seller_type: e.target.value })}>
                  <option value="creator">Creator</option>
                  <option value="business">Business</option>
                </select>
              </div>
              <div>
                <label style={labelStyle}>Status</label>
                <select style={inputStyle} value={editForm.status} onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}>
                  <option value="pending">Pending</option>
                  <option value="active">Active</option>
                  <option value="suspended">Suspended</option>
                </select>
              </div>
            </div>
            <div style={{ marginTop: '12px' }}>
              <label style={labelStyle}>Description</label>
              <textarea style={{ ...inputStyle, minHeight: '80px', resize: 'vertical' }} value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
            </div>
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', marginTop: '16px' }}>
              <button onClick={() => setEditStore(null)} style={btn('var(--bg-secondary)', 'var(--text-primary)')}>Cancel</button>
              <button disabled={saving} onClick={saveEdit} style={btn('#7c3aed', '#fff')}>
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
