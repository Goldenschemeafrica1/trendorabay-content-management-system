import { useState, useEffect, useCallback } from 'react'
import { Check, X, Package, RefreshCw, Edit, Trash2, Eye, MessageSquare } from 'lucide-react'
import api, { BASE_URL } from '../services/api'

const resolveImageUrl = (url) => {
  if (!url) return null
  if (url.startsWith('http') || url.startsWith('data:')) return url
  return `${BASE_URL}${url.startsWith('/') ? '' : '/'}${url}`
}

const STATUS_STYLES = {
  pending: { bg: '#fef3c7', color: '#92400e', label: 'Pending' },
  published: { bg: '#dcfce7', color: '#166534', label: 'Published' },
  promoted: { bg: '#dbeafe', color: '#1d4ed8', label: 'Promoted' },
  rejected: { bg: '#fee2e2', color: '#991b1b', label: 'Rejected' },
  draft: { bg: '#e5e7eb', color: '#374151', label: 'Draft' },
  archived: { bg: '#e5e7eb', color: '#6b7280', label: 'Archived' }
}

const STATUS_FILTERS = ['pending', 'published', 'rejected', 'draft', 'promoted', 'archived', 'all']

const formatPrice = (listing) => {
  if (listing.showcase) return 'Showcase'
  const price = listing.sale_price ?? listing.price
  if (price === null || price === undefined || price === '') return 'Free'
  return `${listing.currency || 'KES'} ${Number(price).toLocaleString()}`
}

export default function Listings() {
  const [listings, setListings] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('pending')
  const [typeFilter, setTypeFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [updating, setUpdating] = useState(null)
  const [error, setError] = useState('')
  const [detail, setDetail] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [editListing, setEditListing] = useState(null)
  const [editForm, setEditForm] = useState({})
  const [saving, setSaving] = useState(false)
  const [closingInquiry, setClosingInquiry] = useState(null)

  const fetchListings = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams()
      if (statusFilter !== 'all') params.set('status', statusFilter)
      if (typeFilter !== 'all') params.set('type', typeFilter)
      if (search.trim()) params.set('search', search.trim())
      const data = await api.get(`/listings?${params.toString()}`, true)
      setListings(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err.message || 'Failed to load listings')
    } finally {
      setLoading(false)
    }
  }, [statusFilter, typeFilter, search])

  useEffect(() => {
    const t = setTimeout(fetchListings, search ? 350 : 0)
    return () => clearTimeout(t)
  }, [fetchListings, search])

  const setStatus = async (listing, status) => {
    setUpdating(listing.id)
    try {
      await api.put(`/listings/${listing.id}/status`, { status })
      await fetchListings()
    } catch (err) {
      setError(err.message || 'Failed to update listing')
    } finally {
      setUpdating(null)
    }
  }

  const openDetail = async (listing) => {
    setDetailLoading(true)
    setDetail({ ...listing, _loading: true })
    try {
      const data = await api.get(`/listings/${listing.id}`, true)
      setDetail(data)
    } catch (err) {
      setError(err.message || 'Failed to load listing details')
      setDetail(null)
    } finally {
      setDetailLoading(false)
    }
  }

  const openEdit = (listing) => {
    setEditListing(listing)
    setEditForm({
      title: listing.title || '',
      description: listing.description || '',
      listing_type: listing.listing_type || 'product',
      category: listing.category || '',
      location: listing.location || '',
      price: listing.price ?? '',
      sale_price: listing.sale_price ?? '',
      currency: listing.currency || 'KES',
      image_url: listing.image_url || '',
      status: listing.status || 'draft',
      showcase: !!listing.showcase
    })
  }

  const saveEdit = async () => {
    setSaving(true)
    setError('')
    try {
      const payload = { ...editForm, price: editForm.price === '' ? null : editForm.price, sale_price: editForm.sale_price === '' ? null : editForm.sale_price }
      await api.put(`/listings/${editListing.id}`, payload)
      setEditListing(null)
      await fetchListings()
      if (detail && detail.id === editListing.id) openDetail(editListing)
    } catch (err) {
      setError(err.message || 'Failed to update listing')
    } finally {
      setSaving(false)
    }
  }

  const deleteListing = async (listing) => {
    if (!confirm(`Delete listing "${listing.title}"? Its inquiries and orders will also be removed.`)) return
    setUpdating(listing.id)
    try {
      await api.delete(`/listings/${listing.id}`)
      setDetail(null)
      await fetchListings()
    } catch (err) {
      setError(err.message || 'Failed to delete listing')
    } finally {
      setUpdating(null)
    }
  }

  const setInquiryStatus = async (inquiryId, status) => {
    if (!detail) return
    setClosingInquiry(inquiryId)
    try {
      await api.put(`/listings/${detail.id}/inquiries/${inquiryId}`, { status })
      const data = await api.get(`/listings/${detail.id}`, true)
      setDetail(data)
    } catch (err) {
      setError(err.message || 'Failed to update inquiry')
    } finally {
      setClosingInquiry(null)
    }
  }

  const counts = listings.reduce((acc, l) => {
    acc[l.status] = (acc[l.status] || 0) + 1
    return acc
  }, {})

  const btn = (bg, color) => ({
    display: 'inline-flex', alignItems: 'center', gap: '4px',
    padding: '5px 10px', borderRadius: '8px', border: 'none', cursor: 'pointer',
    fontSize: '12px', fontWeight: 600, background: bg, color
  })

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 'bold', color: 'var(--text-primary)' }}>Marketplace Listings</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '2px', fontSize: '13px' }}>
            Review products and services submitted by sellers before they appear in the marketplace
          </p>
        </div>
        <button onClick={fetchListings} style={btn('var(--bg-secondary)', 'var(--text-primary)')}>
          <RefreshCw style={{ width: 13, height: 13 }} /> Refresh
        </button>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
        <input
          type="text"
          placeholder="Search title, seller, email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{
            flex: '1 1 240px', padding: '8px 12px', fontSize: '13px',
            background: 'var(--bg-secondary)', border: '1px solid var(--border-color)',
            borderRadius: '10px', outline: 'none', color: 'var(--text-primary)'
          }}
        />
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} style={{ padding: '8px 12px', fontSize: '13px', borderRadius: '10px', border: '1px solid var(--border-color)', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}>
          <option value="all">All types</option>
          <option value="product">Products</option>
          <option value="service">Services</option>
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ padding: '8px 12px', fontSize: '13px', borderRadius: '10px', border: '1px solid var(--border-color)', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}>
          {STATUS_FILTERS.map(s => <option key={s} value={s}>{s === 'all' ? 'All statuses' : s[0].toUpperCase() + s.slice(1)}</option>)}
        </select>
      </div>

      {error && <p style={{ color: '#dc2626', fontSize: '13px' }}>{error}</p>}

      {/* Pending count banner */}
      {counts.pending > 0 && statusFilter !== 'pending' && (
        <button onClick={() => setStatusFilter('pending')} style={{ ...btn('#fef3c7', '#92400e'), alignSelf: 'flex-start' }}>
          {counts.pending} listing{counts.pending > 1 ? 's' : ''} awaiting review — view pending
        </button>
      )}

      {/* List */}
      {loading ? (
        <p style={{ color: 'var(--text-secondary)', padding: '24px 0' }}>Loading listings...</p>
      ) : listings.length === 0 ? (
        <div style={{ padding: '48px', textAlign: 'center', color: 'var(--text-secondary)', background: 'var(--bg-secondary)', borderRadius: '16px' }}>
          <Package style={{ width: 32, height: 32, margin: '0 auto 12px', opacity: 0.4 }} />
          No listings found{statusFilter !== 'all' ? ` with status "${statusFilter}"` : ''}.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {listings.map((l) => {
            const st = STATUS_STYLES[l.status] || STATUS_STYLES.draft
            const seller = l.username || l.user_email || `User #${l.user_id}`
            return (
              <div key={l.id} style={{
                display: 'flex', alignItems: 'center', gap: '14px',
                background: 'color-mix(in srgb, var(--bg-primary) 95%, transparent)',
                border: '1px solid var(--border-color)', borderRadius: '14px',
                padding: '12px 14px', flexWrap: 'wrap'
              }}>
                <div style={{
                  width: '52px', height: '52px', borderRadius: '10px', flexShrink: 0,
                  background: l.image_url ? `url(${resolveImageUrl(l.image_url)}) center/cover` : 'var(--bg-secondary)',
                  border: '1px solid var(--border-color)'
                }} />
                <div style={{ flex: '1 1 220px', minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: 600, fontSize: '14px', color: 'var(--text-primary)' }}>{l.title}</span>
                    <span style={{ fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', padding: '2px 7px', borderRadius: '99px', background: 'var(--bg-secondary)', color: 'var(--text-secondary)' }}>
                      {l.listing_type === 'service' ? 'Service' : 'Product'}
                    </span>
                    <span style={{ fontSize: '10px', fontWeight: 700, padding: '2px 8px', borderRadius: '99px', background: st.bg, color: st.color }}>
                      {st.label}
                    </span>
                    {l.showcase ? <span style={{ fontSize: '10px', fontWeight: 700, padding: '2px 8px', borderRadius: '99px', background: '#ede9fe', color: '#6d28d9' }}>Showcase</span> : null}
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '3px' }}>
                    {seller}{l.user_email && l.username ? ` (${l.user_email})` : ''}
                    {l.category ? ` • ${l.category}` : ''}{l.location ? ` • ${l.location}` : ''}
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                    {formatPrice(l)} • {new Date(l.created_at).toLocaleDateString()}
                    {l.description ? ` • ${l.description.slice(0, 80)}${l.description.length > 80 ? '…' : ''}` : ''}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button disabled={detailLoading && detail?.id === l.id} onClick={() => openDetail(l)} style={btn('var(--bg-secondary)', 'var(--text-primary)')}>
                    <Eye style={{ width: 12, height: 12 }} /> Details
                  </button>
                  <button onClick={() => openEdit(l)} style={btn('var(--bg-secondary)', 'var(--text-primary)')}>
                    <Edit style={{ width: 12, height: 12 }} /> Edit
                  </button>
                  {['pending', 'rejected', 'draft', 'archived'].includes(l.status) && (
                    <button disabled={updating === l.id} onClick={() => setStatus(l, 'published')} style={btn('#16a34a', '#fff')}>
                      <Check style={{ width: 12, height: 12 }} /> Approve
                    </button>
                  )}
                  {l.status === 'pending' && (
                    <button disabled={updating === l.id} onClick={() => setStatus(l, 'rejected')} style={btn('#dc2626', '#fff')}>
                      <X style={{ width: 12, height: 12 }} /> Reject
                    </button>
                  )}
                  {['published', 'promoted'].includes(l.status) && (
                    <button disabled={updating === l.id} onClick={() => setStatus(l, 'draft')} style={btn('var(--bg-secondary)', 'var(--text-primary)')}>
                      Unpublish
                    </button>
                  )}
                  <button disabled={updating === l.id} onClick={() => deleteListing(l)} style={btn('#fee2e2', '#991b1b')}>
                    <Trash2 style={{ width: 12, height: 12 }} />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Detail modal */}
      {detail && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '16px'
        }} onClick={() => setDetail(null)}>
          <div style={{
            background: 'var(--bg-primary)', borderRadius: '16px', maxWidth: '720px', width: '100%',
            maxHeight: '90vh', overflow: 'auto', padding: '24px',
            border: '1px solid var(--border-color)'
          }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
              <div>
                <h2 style={{ fontSize: '18px', fontWeight: 'bold', color: 'var(--text-primary)' }}>{detail.title}</h2>
                <div style={{ display: 'flex', gap: '6px', marginTop: '6px', flexWrap: 'wrap', fontSize: '11px', color: 'var(--text-secondary)' }}>
                  <span>{detail.listing_type === 'service' ? 'Service' : 'Product'}</span>
                  {detail.category && <span>• {detail.category}</span>}
                  {detail.location && <span>• {detail.location}</span>}
                  <span>• {formatPrice(detail)}</span>
                  <span>• {detail.views || 0} views</span>
                </div>
              </div>
              <button onClick={() => setDetail(null)} style={{ padding: '6px', background: 'var(--bg-secondary)', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>
                <X style={{ width: '16px', height: '16px', color: 'var(--text-secondary)' }} />
              </button>
            </div>

            {detail._loading || detailLoading ? (
              <p style={{ color: 'var(--text-secondary)', padding: '24px 0' }}>Loading details...</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {/* Seller */}
                <div style={{ background: 'var(--bg-secondary)', borderRadius: '12px', padding: '14px', fontSize: '13px' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Seller: </span>
                  <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                    {[detail.first_name, detail.last_name].filter(Boolean).join(' ') || detail.username || detail.user_email || `User #${detail.user_id}`}
                  </span>
                  {detail.user_email && <span style={{ color: 'var(--text-secondary)' }}> ({detail.user_email})</span>}
                  {detail.created_at && <span style={{ color: 'var(--text-secondary)' }}> • Listed {new Date(detail.created_at).toLocaleDateString()}</span>}
                </div>

                {detail.description && <p style={{ fontSize: '13px', color: 'var(--text-secondary)', whiteSpace: 'pre-wrap' }}>{detail.description}</p>}
                {detail.image_url && <img src={resolveImageUrl(detail.image_url)} alt={detail.title} style={{ maxWidth: '100%', maxHeight: '240px', borderRadius: '12px', objectFit: 'cover' }} />}

                {/* Orders */}
                <div>
                  <h3 style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px' }}>Orders ({detail.orders?.length || 0})</h3>
                  {!detail.orders || detail.orders.length === 0 ? (
                    <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>No orders yet.</p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      {detail.orders.map((o) => (
                        <div key={o.id} style={{ display: 'flex', gap: '10px', padding: '8px 10px', borderRadius: '10px', border: '1px solid var(--border-color)', fontSize: '12px', flexWrap: 'wrap' }}>
                          <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{o.buyer_email || 'Guest'}</span>
                          <span style={{ color: 'var(--text-secondary)' }}>{o.currency || 'KES'} {Number(o.amount).toLocaleString()}</span>
                          <span style={{
                            fontSize: '10px', fontWeight: 700, padding: '2px 8px', borderRadius: '99px',
                            background: o.status === 'paid' ? '#dcfce7' : o.status === 'cancelled' || o.status === 'refunded' ? '#fee2e2' : '#fef3c7',
                            color: o.status === 'paid' ? '#166534' : o.status === 'cancelled' || o.status === 'refunded' ? '#991b1b' : '#92400e'
                          }}>{o.status}</span>
                          <span style={{ color: 'var(--text-secondary)' }}>{new Date(o.created_at).toLocaleDateString()}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Inquiries */}
                <div>
                  <h3 style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <MessageSquare style={{ width: 14, height: 14 }} /> Inquiries ({detail.inquiries?.length || 0})
                  </h3>
                  {!detail.inquiries || detail.inquiries.length === 0 ? (
                    <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>No inquiries yet.</p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      {detail.inquiries.map((i) => (
                        <div key={i.id} style={{ padding: '8px 10px', borderRadius: '10px', border: '1px solid var(--border-color)', fontSize: '12px' }}>
                          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
                            <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{i.name}</span>
                            <span style={{ color: 'var(--text-secondary)' }}>{i.email}{i.phone ? ` • ${i.phone}` : ''}</span>
                            <span style={{
                              fontSize: '10px', fontWeight: 700, padding: '2px 8px', borderRadius: '99px',
                              background: i.status === 'new' ? '#fef3c7' : i.status === 'closed' ? '#e5e7eb' : '#dcfce7',
                              color: i.status === 'new' ? '#92400e' : i.status === 'closed' ? '#6b7280' : '#166534'
                            }}>{i.status}</span>
                            <span style={{ color: 'var(--text-secondary)', marginLeft: 'auto' }}>{new Date(i.created_at).toLocaleDateString()}</span>
                          </div>
                          {i.message && <p style={{ color: 'var(--text-secondary)', marginTop: '4px' }}>{i.message}</p>}
                          {i.status !== 'closed' && (
                            <button
                              disabled={closingInquiry === i.id}
                              onClick={() => setInquiryStatus(i.id, 'closed')}
                              style={{ ...btn('var(--bg-secondary)', 'var(--text-primary)'), marginTop: '6px' }}
                            >
                              Mark closed
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                  <button disabled={updating === detail.id} onClick={() => deleteListing(detail)} style={btn('#fee2e2', '#991b1b')}>
                    <Trash2 style={{ width: 12, height: 12 }} /> Delete Listing
                  </button>
                  <button onClick={() => { setDetail(null); openEdit(detail) }} style={btn('var(--bg-secondary)', 'var(--text-primary)')}>
                    <Edit style={{ width: 12, height: 12 }} /> Edit Listing
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Edit modal */}
      {editListing && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '16px'
        }} onClick={() => setEditListing(null)}>
          <div style={{
            background: 'var(--bg-primary)', borderRadius: '16px', maxWidth: '720px', width: '100%',
            maxHeight: '90vh', overflow: 'auto', padding: '24px',
            border: '1px solid var(--border-color)'
          }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 'bold', color: 'var(--text-primary)' }}>Edit Listing — {editListing.title}</h2>
              <button onClick={() => setEditListing(null)} style={{ padding: '6px', background: 'var(--bg-secondary)', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>
                <X style={{ width: '16px', height: '16px', color: 'var(--text-secondary)' }} />
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>Title</label>
                <input
                  value={editForm.title}
                  onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', fontSize: '13px', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: '10px', outline: 'none', color: 'var(--text-primary)', boxSizing: 'border-box' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>Type</label>
                <select value={editForm.listing_type} onChange={(e) => setEditForm({ ...editForm, listing_type: e.target.value })} style={{ width: '100%', padding: '8px 12px', fontSize: '13px', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: '10px', color: 'var(--text-primary)' }}>
                  <option value="product">Product</option>
                  <option value="service">Service</option>
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>Status</label>
                <select value={editForm.status} onChange={(e) => setEditForm({ ...editForm, status: e.target.value })} style={{ width: '100%', padding: '8px 12px', fontSize: '13px', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: '10px', color: 'var(--text-primary)' }}>
                  {STATUS_FILTERS.filter(s => s !== 'all').map(s => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>Category</label>
                <input value={editForm.category} onChange={(e) => setEditForm({ ...editForm, category: e.target.value })} style={{ width: '100%', padding: '8px 12px', fontSize: '13px', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: '10px', outline: 'none', color: 'var(--text-primary)', boxSizing: 'border-box' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>Location</label>
                <input value={editForm.location} onChange={(e) => setEditForm({ ...editForm, location: e.target.value })} style={{ width: '100%', padding: '8px 12px', fontSize: '13px', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: '10px', outline: 'none', color: 'var(--text-primary)', boxSizing: 'border-box' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>Price</label>
                <input type="number" step="0.01" value={editForm.price} onChange={(e) => setEditForm({ ...editForm, price: e.target.value })} style={{ width: '100%', padding: '8px 12px', fontSize: '13px', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: '10px', outline: 'none', color: 'var(--text-primary)', boxSizing: 'border-box' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>Sale Price</label>
                <input type="number" step="0.01" value={editForm.sale_price} onChange={(e) => setEditForm({ ...editForm, sale_price: e.target.value })} style={{ width: '100%', padding: '8px 12px', fontSize: '13px', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: '10px', outline: 'none', color: 'var(--text-primary)', boxSizing: 'border-box' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>Currency</label>
                <input value={editForm.currency} onChange={(e) => setEditForm({ ...editForm, currency: e.target.value })} style={{ width: '100%', padding: '8px 12px', fontSize: '13px', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: '10px', outline: 'none', color: 'var(--text-primary)', boxSizing: 'border-box' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>Image URL</label>
                <input value={editForm.image_url} onChange={(e) => setEditForm({ ...editForm, image_url: e.target.value })} style={{ width: '100%', padding: '8px 12px', fontSize: '13px', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: '10px', outline: 'none', color: 'var(--text-primary)', boxSizing: 'border-box' }} />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', paddingTop: '18px' }}>
                <input type="checkbox" id="showcase" checked={editForm.showcase} onChange={(e) => setEditForm({ ...editForm, showcase: e.target.checked })} />
                <label htmlFor="showcase" style={{ fontSize: '13px', color: 'var(--text-primary)' }}>Showcase listing</label>
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>Description</label>
                <textarea value={editForm.description} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} rows={4} style={{ width: '100%', padding: '8px 12px', fontSize: '13px', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: '10px', outline: 'none', color: 'var(--text-primary)', boxSizing: 'border-box', resize: 'vertical' }} />
              </div>
            </div>
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', marginTop: '16px' }}>
              <button onClick={() => setEditListing(null)} style={btn('var(--bg-secondary)', 'var(--text-primary)')}>Cancel</button>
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
