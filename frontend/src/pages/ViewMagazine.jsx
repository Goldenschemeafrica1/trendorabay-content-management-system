import { useState, useEffect, useContext } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api from '../services/api'
import { HeaderVisibilityContext, SidebarVisibilityContext, ThemeContext } from '../contexts/LayoutContexts'

const BASE_URL = import.meta.env.VITE_API_URL?.replace('/api', '') ||
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
    ? 'http://localhost:5002'
    : 'https://trendorabay-content-management-system.onrender.com');

export default function ViewMagazine() {
  const navigate = useNavigate()
  const { id } = useParams()
  const { setHideHeader } = useContext(HeaderVisibilityContext)
  const { setHideSidebar } = useContext(SidebarVisibilityContext)
  const { isDarkMode } = useContext(ThemeContext)
  const [magazine, setMagazine] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setHideHeader(false)
    setHideSidebar(false)
  }, [setHideHeader, setHideSidebar])

  useEffect(() => {
    const fetchMagazine = async () => {
      try {
        const data = await api.get(`/magazines/${id}`)
        setMagazine(data)
        setLoading(false)
      } catch (error) {
        console.error('Failed to fetch magazine:', error)
        alert('Failed to load magazine')
        navigate('/dashboard/magazines')
      }
    }
    fetchMagazine()
  }, [id, navigate])

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
        <div style={{ color: isDarkMode ? '#94a3b8' : '#64748b' }}>Loading...</div>
      </div>
    )
  }

  if (!magazine) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
        <div style={{ color: isDarkMode ? '#94a3b8' : '#64748b' }}>Magazine not found</div>
      </div>
    )
  }

  return (
    <div style={{
      padding: '24px 32px',
      background: isDarkMode ? '#0f172a' : '#ffffff',
      minHeight: '100vh'
    }}>
      <button
        onClick={() => navigate('/dashboard/magazines')}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '8px 16px',
          background: isDarkMode ? '#1e293b' : '#f8fafc',
          border: isDarkMode ? '1px solid #334155' : '1px solid #e2e8f0',
          borderRadius: '8px',
          color: isDarkMode ? '#f1f5f9' : '#0f172a',
          cursor: 'pointer',
          fontSize: '13px',
          fontWeight: '500',
          marginBottom: '24px',
          transition: 'all 0.2s ease'
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.background = isDarkMode ? '#334155' : '#e2e8f0'
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = isDarkMode ? '#1e293b' : '#f8fafc'
        }}
      >
        ← Back to Magazines
      </button>

      <div style={{
        maxWidth: '900px',
        margin: '0 auto',
        display: 'flex',
        gap: '32px',
        alignItems: 'flex-start'
      }}>
        {/* Cover Image */}
        {magazine.cover_image_url && (
          <div style={{
            width: '40%',
            aspectRatio: '3/4',
            borderRadius: '16px',
            overflow: 'hidden',
            background: isDarkMode ? '#1e293b' : '#f8fafc',
            flexShrink: 0
          }}>
            <img
              src={magazine.cover_image_url.startsWith('http') ? magazine.cover_image_url : `${BASE_URL}${magazine.cover_image_url}`}
              alt={magazine.title}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover'
              }}
            />
          </div>
        )}

        {/* Details */}
        <div style={{ flex: 1 }}>
          {/* Title */}
          <h1 style={{
            fontSize: '32px',
            fontWeight: '700',
            color: isDarkMode ? '#f1f5f9' : '#0f172a',
            marginBottom: '16px'
          }}>
            {magazine.title}
          </h1>

          {/* Meta Info */}
          <div style={{
            display: 'flex',
            gap: '16px',
            marginBottom: '32px',
            flexWrap: 'wrap'
          }}>
            {magazine.issue && (
              <span style={{
                padding: '6px 12px',
                background: isDarkMode ? '#1e293b' : '#f8fafc',
                border: isDarkMode ? '1px solid #334155' : '1px solid #e2e8f0',
                borderRadius: '8px',
                fontSize: '13px',
                color: isDarkMode ? '#94a3b8' : '#64748b'
              }}>
                {magazine.issue}
              </span>
            )}
            {magazine.published_date && (
              <span style={{
                padding: '6px 12px',
                background: isDarkMode ? '#1e293b' : '#f8fafc',
                border: isDarkMode ? '1px solid #334155' : '1px solid #e2e8f0',
                borderRadius: '8px',
                fontSize: '13px',
                color: isDarkMode ? '#94a3b8' : '#64748b'
              }}>
                {new Date(magazine.published_date).toLocaleDateString()}
              </span>
            )}
            {magazine.category_name && (
              <span style={{
                padding: '6px 12px',
                background: isDarkMode ? '#1e293b' : '#f8fafc',
                border: isDarkMode ? '1px solid #334155' : '1px solid #e2e8f0',
                borderRadius: '8px',
                fontSize: '13px',
                color: isDarkMode ? '#94a3b8' : '#64748b'
              }}>
                {magazine.category_name}
              </span>
            )}
          </div>

          {/* Price */}
          <div style={{
            background: isDarkMode ? '#1e293b' : '#f8fafc',
            borderRadius: '12px',
            padding: '20px',
            border: isDarkMode ? '1px solid #334155' : '1px solid #e2e8f0',
            marginBottom: '24px'
          }}>
            <h2 style={{
              fontSize: '16px',
              fontWeight: '600',
              color: isDarkMode ? '#f1f5f9' : '#0f172a',
              marginBottom: '12px'
            }}>
              Pricing
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {magazine.price && (
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '14px', color: isDarkMode ? '#94a3b8' : '#64748b' }}>Price:</span>
                  <span style={{ fontSize: '14px', fontWeight: '600', color: isDarkMode ? '#f1f5f9' : '#0f172a' }}>${magazine.price}</span>
                </div>
              )}
              {magazine.digital_price && (
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '14px', color: isDarkMode ? '#94a3b8' : '#64748b' }}>Digital:</span>
                  <span style={{ fontSize: '14px', fontWeight: '600', color: isDarkMode ? '#f1f5f9' : '#0f172a' }}>${magazine.digital_price}</span>
                </div>
              )}
              {magazine.print_price && (
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '14px', color: isDarkMode ? '#94a3b8' : '#64748b' }}>Print:</span>
                  <span style={{ fontSize: '14px', fontWeight: '600', color: isDarkMode ? '#f1f5f9' : '#0f172a' }}>${magazine.print_price}</span>
                </div>
              )}
              {magazine.subscription_price && (
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '14px', color: isDarkMode ? '#94a3b8' : '#64748b' }}>Subscription:</span>
                  <span style={{ fontSize: '14px', fontWeight: '600', color: isDarkMode ? '#f1f5f9' : '#0f172a' }}>${magazine.subscription_price}</span>
                </div>
              )}
            </div>
          </div>

          {/* Description */}
          {magazine.description && (
            <div style={{
              background: isDarkMode ? '#1e293b' : '#f8fafc',
              borderRadius: '12px',
              padding: '24px',
              border: isDarkMode ? '1px solid #334155' : '1px solid #e2e8f0',
              marginBottom: '24px'
            }}>
              <h2 style={{
                fontSize: '18px',
                fontWeight: '600',
                color: isDarkMode ? '#f1f5f9' : '#0f172a',
                marginBottom: '12px'
              }}>
                Description
              </h2>
              <p style={{
                fontSize: '14px',
                lineHeight: '1.6',
                color: isDarkMode ? '#94a3b8' : '#64748b'
              }}>
                {magazine.description}
              </p>
            </div>
          )}

          {/* Stats */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '16px'
          }}>
            {magazine.views !== undefined && (
              <div style={{
                background: isDarkMode ? '#1e293b' : '#f8fafc',
                borderRadius: '12px',
                padding: '16px',
                border: isDarkMode ? '1px solid #334155' : '1px solid #e2e8f0'
              }}>
                <p style={{
                  fontSize: '12px',
                  color: isDarkMode ? '#94a3b8' : '#64748b',
                  marginBottom: '4px'
                }}>
                  Views
                </p>
                <h3 style={{
                  fontSize: '24px',
                  fontWeight: '700',
                  color: isDarkMode ? '#f1f5f9' : '#0f172a',
                  margin: 0
                }}>
                  {magazine.views.toLocaleString()}
                </h3>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
