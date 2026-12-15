import { useState, useEffect, useContext } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Users,
  FileText,
  BookOpen,
  Building2,
  Calendar,
  DollarSign,
  Eye,
  TrendingUp,
  ExternalLink,
  Filter,
  Plus,
  Mic,
  Image as ImageIcon,
  ShoppingBag,
  CheckCircle,
    AlertCircle,
  MoreHorizontal,
  ArrowUp,
  ArrowDown,
  Home,
  Edit,
  Trash2
} from 'lucide-react'
import { ThemeContext } from '../contexts/LayoutContexts'
import api from '../services/api'

const ACTIVITY_ICONS = { FileText, BookOpen, Calendar, Users, Mic, ImageIcon, ShoppingBag, Eye, DollarSign, Home, Edit, Trash2 }

function timeAgo(dateStr) {
  const then = new Date(dateStr).getTime()
  if (isNaN(then)) return ''
  const diff = Date.now() - then
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d ago`
  return new Date(dateStr).toLocaleDateString()
}

export default function Overview() {
  const { isDarkMode } = useContext(ThemeContext)
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [dateRange, setDateRange] = useState('Last 30 Days')
  const [statusFilter, setStatusFilter] = useState('All')

  // Statistics data
  const [stats, setStats] = useState({
    totalMembers: 0,
    publishedArticles: 0,
    totalMagazines: 0,
    activeCommunities: 0,
    publishedOpportunities: 0,
    activeAdvertisements: 0,
    websiteVisitors: 0,
    totalRevenue: 0
  })

  // Pending writer applications
  const [pendingApplications, setPendingApplications] = useState([])
  const [pendingListings, setPendingListings] = useState([])

  // Recent content
  const [recentContent, setRecentContent] = useState([])

  // Active & scheduled ads
  const [activeAds, setActiveAds] = useState([])

  // Recent activity
  const [recentActivity, setRecentActivity] = useState([])

  // Recent member registrations
  const [recentRegistrations, setRecentRegistrations] = useState([])

  useEffect(() => {
    fetchOverviewData()
  }, [dateRange])

  const fetchOverviewData = async () => {
    try {
      setLoading(true)
      const data = await api.get('/overview', false, false)

      // Set statistics
      setStats(data.stats || {
        totalMembers: 0,
        publishedArticles: 0,
        totalMagazines: 0,
        activeCommunities: 0,
        publishedOpportunities: 0,
        activeAdvertisements: 0,
        websiteVisitors: 0,
        totalRevenue: 0
      })

      // Set recent content
      setRecentContent(data.recentContent || [])

      // Fetch active & scheduled ads
      try {
        const ads = await api.get('/advertisements', true)
        const now = new Date()
        const relevant = (Array.isArray(ads) ? ads : []).filter(ad => {
          const start = ad.start_date || ad.startDate
          const isScheduled = start && new Date(start) > now
          return ad.active || isScheduled
        }).slice(0, 3)
        setActiveAds(relevant)
      } catch (adsError) {
        console.error('Failed to fetch advertisements:', adsError)
      }

      // Set recent activity
      setRecentActivity((data.recentActivity || []).slice(0, 3).map(a => ({
        ...a,
        icon: ACTIVITY_ICONS[a.icon] || FileText
      })))

      // Fetch recent member registrations
      try {
        const regs = await api.get('/notifications/recent-registrations', true)
        setRecentRegistrations((Array.isArray(regs) ? regs : []).slice(0, 3))
      } catch (regError) {
        console.error('Failed to fetch recent registrations:', regError)
      }

      // Fetch pending writer applications
      try {
        const apps = await api.get('/write-applications', true)
        const pending = (Array.isArray(apps) ? apps : []).filter(a =>
          ['pending', 'new'].includes(a.status)
        ).slice(0, 3)
        setPendingApplications(pending)
      } catch (appError) {
        console.error('Failed to fetch pending applications:', appError)
      }

      // Fetch pending marketplace listings
      try {
        const listings = await api.get('/listings?status=pending', true)
        setPendingListings((Array.isArray(listings) ? listings : []).slice(0, 3))
      } catch (listingError) {
        console.error('Failed to fetch pending listings:', listingError)
      }

      setLoading(false)
    } catch (error) {
      console.error('Failed to fetch overview data:', error)
      setLoading(false)
    }
  }

  const quickActions = [
    { name: 'Create Article', icon: FileText, href: '/dashboard/stories/create' },
    { name: 'Add Magazine', icon: BookOpen, href: '/dashboard/magazines/create' },
    { name: 'Publish Opportunity', icon: Calendar, href: '/dashboard/events/create' },
    { name: 'Add Podcast Episode', icon: Mic, href: '/dashboard/podcasts' },
    { name: 'Create Advertisement', icon: ImageIcon, href: '/dashboard/advertisements' },
    { name: 'Add Product', icon: ShoppingBag, href: '/dashboard/merchandise/create' },
    { name: 'Review Applications', icon: Users, href: '/dashboard/pitch-applications' },
  ]

  const statCards = [
    { label: 'Total Members', value: stats.totalMembers, icon: Users, change: '+12%', changeLabel: 'vs last 30 days' },
    { label: 'Published Articles', value: stats.publishedArticles, icon: FileText, change: '+8%', changeLabel: 'vs last 30 days' },
    { label: 'Total Magazines', value: stats.totalMagazines, icon: BookOpen, change: '+5%', changeLabel: 'vs last 30 days' },
    { label: 'Active Communities', value: stats.activeCommunities, icon: Building2, change: '+15%', changeLabel: 'vs last 30 days' },
    { label: 'Published Opportunities', value: stats.publishedOpportunities, icon: Calendar, change: '+10%', changeLabel: 'vs last 30 days' },
    { label: 'Active Advertisements', value: stats.activeAdvertisements, icon: ImageIcon, change: '+3%', changeLabel: 'vs last 30 days' },
    { label: 'Website Visitors', value: stats.websiteVisitors.toLocaleString(), icon: Eye, change: '+18%', changeLabel: 'vs last 30 days' },
    { label: 'Total Revenue', value: `$${stats.totalRevenue.toLocaleString()}`, icon: DollarSign, change: '+22%', changeLabel: 'vs last 30 days' },
  ]

  const getCurrentDate = () => {
    return new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'Published': return { bg: '#dcfce7', text: '#166534' }
      case 'Draft': return { bg: '#fef3c7', text: '#92400e' }
      case 'Pending Review': return { bg: '#dbeafe', text: '#1e40af' }
      case 'Scheduled': return { bg: '#e0e7ff', text: '#3730a3' }
      case 'Archived': return { bg: '#f1f5f9', text: '#475569' }
      default: return { bg: '#f1f5f9', text: '#475569' }
    }
  }

  const filteredContent = recentContent.filter(item =>
    statusFilter === 'All' || item.status === statusFilter
  )

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100vh',
        background: isDarkMode ? '#0f172a' : '#ffffff'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{
            width: '48px',
            height: '48px',
            border: '3px solid #e2e8f0',
            borderTopColor: '#8b5cf6',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            margin: '0 auto 16px'
          }} />
          <p style={{ color: isDarkMode ? '#94a3b8' : '#64748b', fontSize: '14px' }}>Loading overview...</p>
        </div>
      </div>
    )
  }

  return (
    <div style={{
      padding: '0 32px 24px',
      background: isDarkMode ? '#0f172a' : '#ffffff',
      minHeight: '100vh'
    }}>
      {/* Page Header */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: '14px',
        flexWrap: 'wrap',
        gap: '16px'
      }}>
        <div>
          <h1 style={{
            fontSize: '32px',
            fontWeight: '700',
            color: isDarkMode ? '#f1f5f9' : '#0f172a',
            marginBottom: '4px'
          }}>
            Overview
          </h1>
          <p style={{
            fontSize: '14px',
            color: isDarkMode ? '#94a3b8' : '#64748b'
          }}>
            Here's what's happening across Trendorabay
          </p>
        </div>

        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '16px',
          flexWrap: 'wrap'
        }}>
          <span style={{
            fontSize: '13px',
            color: isDarkMode ? '#94a3b8' : '#64748b',
            fontWeight: '500'
          }}>
            {getCurrentDate()}
          </span>

          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '8px 12px',
            background: isDarkMode ? '#1e293b' : '#f8fafc',
            borderRadius: '10px',
            border: isDarkMode ? '1px solid #334155' : '1px solid #e2e8f0'
          }}>
            <Filter style={{ width: '16px', height: '16px', color: '#64748b' }} />
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              style={{
                border: 'none',
                background: 'transparent',
                fontSize: '13px',
                color: isDarkMode ? '#f1f5f9' : '#0f172a',
                outline: 'none',
                cursor: 'pointer'
              }}
            >
              <option value="Today">Today</option>
              <option value="Last 7 Days">Last 7 Days</option>
              <option value="Last 30 Days">Last 30 Days</option>
              <option value="Custom Range">Custom Range</option>
            </select>
          </div>

          <a
            href="https://trendorabay.com"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 16px',
              background: '#8b5cf6',
              color: 'white',
              borderRadius: '10px',
              textDecoration: 'none',
              fontSize: '13px',
              fontWeight: '600',
              transition: 'all 0.2s ease'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = '#7c3aed'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = '#8b5cf6'
            }}
          >
            View Website
            <ExternalLink style={{ width: '16px', height: '16px' }} />
          </a>
        </div>
      </div>

      {/* Statistics Cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '16px',
        marginBottom: '32px'
      }}>
        {statCards.map((stat, index) => (
          <div
            key={index}
            style={{
              background: isDarkMode ? '#1e293b' : 'white',
              borderRadius: '12px',
              padding: '8px 10px',
              border: isDarkMode ? '1px solid #334155' : '1px solid #e2e8f0',
              boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
              transition: 'all 0.2s ease'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)'
              e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.1)'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)'
              e.currentTarget.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.05)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2px' }}>
              <div style={{
                width: '22px',
                height: '22px',
                background: '#f5f3ff',
                borderRadius: '6px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <stat.icon style={{ width: '12px', height: '12px', color: '#8b5cf6' }} />
              </div>
              {stat.change && (
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '2px',
                  padding: '1px 4px',
                  background: '#dcfce7',
                  borderRadius: '4px'
                }}>
                  <ArrowUp style={{ width: '8px', height: '8px', color: '#166534' }} />
                  <span style={{ fontSize: '9px', fontWeight: '600', color: '#166534' }}>{stat.change}</span>
                </div>
              )}
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
              <h3 style={{
                fontSize: '16px',
                fontWeight: '700',
                color: isDarkMode ? '#f1f5f9' : '#0f172a',
                margin: 0
              }}>
                {stat.value}
              </h3>
              <p style={{
                fontSize: '10px',
                color: isDarkMode ? '#94a3b8' : '#64748b',
                fontWeight: '500',
                margin: 0
              }}>
                {stat.label}
              </p>
            </div>
            {stat.changeLabel && (
              <p style={{
                fontSize: '9px',
                color: isDarkMode ? '#64748b' : '#94a3b8',
                margin: '1px 0 0'
              }}>
                {stat.changeLabel}
              </p>
            )}
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div style={{
        background: isDarkMode ? '#1e293b' : 'white',
        borderRadius: '12px',
        padding: '12px 16px',
        border: isDarkMode ? '1px solid #334155' : '1px solid #e2e8f0',
        marginBottom: '32px'
      }}>
        <h2 style={{
          fontSize: '14px',
          fontWeight: '700',
          color: isDarkMode ? '#f1f5f9' : '#0f172a',
          marginBottom: '10px'
        }}>
          Quick Actions
        </h2>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(90px, 1fr))',
          gap: '8px'
        }}>
          {quickActions.map((action, index) => (
            <a
              key={index}
              href={action.href}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '5px',
                padding: '8px 6px',
                background: isDarkMode ? '#0f172a' : '#f8fafc',
                borderRadius: '8px',
                border: isDarkMode ? '1px solid #334155' : '1px solid #e2e8f0',
                textDecoration: 'none',
                transition: 'all 0.2s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-2px)'
                e.currentTarget.style.borderColor = '#8b5cf6'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)'
                e.currentTarget.style.borderColor = isDarkMode ? '#334155' : '#e2e8f0'
              }}
            >
              <div style={{
                width: '24px',
                height: '24px',
                background: '#f5f3ff',
                borderRadius: '6px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <action.icon style={{ width: '13px', height: '13px', color: '#8b5cf6' }} />
              </div>
              <span style={{
                fontSize: '10px',
                fontWeight: '600',
                color: isDarkMode ? '#f1f5f9' : '#0f172a',
                textAlign: 'center'
              }}>
                {action.name}
              </span>
            </a>
          ))}
        </div>
      </div>

      {/* Recent Content */}
      <div style={{
        background: isDarkMode ? '#1e293b' : 'white',
        borderRadius: '16px',
        padding: '16px 20px',
        border: isDarkMode ? '1px solid #334155' : '1px solid #e2e8f0',
        marginBottom: '32px'
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '12px',
          flexWrap: 'wrap',
          gap: '12px'
        }}>
          <h2 style={{
            fontSize: '16px',
            fontWeight: '700',
            color: isDarkMode ? '#f1f5f9' : '#0f172a'
          }}>
            Recent Content
          </h2>
          <div style={{
            display: 'flex',
            gap: '12px',
            flexWrap: 'wrap'
          }}>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              style={{
                padding: '8px 12px',
                borderRadius: '8px',
                border: isDarkMode ? '1px solid #334155' : '1px solid #e2e8f0',
                background: isDarkMode ? '#0f172a' : '#f8fafc',
                fontSize: '13px',
                color: isDarkMode ? '#f1f5f9' : '#0f172a',
                outline: 'none',
                cursor: 'pointer'
              }}
            >
              <option value="All">All Status</option>
              <option value="Published">Published</option>
              <option value="Draft">Draft</option>
              <option value="Pending Review">Pending Review</option>
              <option value="Scheduled">Scheduled</option>
              <option value="Archived">Archived</option>
            </select>
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{
            width: '100%',
            borderCollapse: 'collapse'
          }}>
            <thead>
              <tr style={{
                borderBottom: isDarkMode ? '1px solid #334155' : '1px solid #e2e8f0'
              }}>
                <th style={{
                  padding: '8px 10px',
                  textAlign: 'left',
                  fontSize: '11px',
                  fontWeight: '600',
                  color: isDarkMode ? '#94a3b8' : '#64748b',
                  textTransform: 'uppercase'
                }}>
                  Title
                </th>
                <th style={{
                  padding: '8px 10px',
                  textAlign: 'left',
                  fontSize: '11px',
                  fontWeight: '600',
                  color: isDarkMode ? '#94a3b8' : '#64748b',
                  textTransform: 'uppercase'
                }}>
                  Type
                </th>
                <th style={{
                  padding: '8px 10px',
                  textAlign: 'left',
                  fontSize: '11px',
                  fontWeight: '600',
                  color: isDarkMode ? '#94a3b8' : '#64748b',
                  textTransform: 'uppercase'
                }}>
                  Author
                </th>
                <th style={{
                  padding: '8px 10px',
                  textAlign: 'left',
                  fontSize: '11px',
                  fontWeight: '600',
                  color: isDarkMode ? '#94a3b8' : '#64748b',
                  textTransform: 'uppercase'
                }}>
                  Category
                </th>
                <th style={{
                  padding: '8px 10px',
                  textAlign: 'left',
                  fontSize: '11px',
                  fontWeight: '600',
                  color: isDarkMode ? '#94a3b8' : '#64748b',
                  textTransform: 'uppercase'
                }}>
                  Status
                </th>
                <th style={{
                  padding: '8px 10px',
                  textAlign: 'left',
                  fontSize: '11px',
                  fontWeight: '600',
                  color: isDarkMode ? '#94a3b8' : '#64748b',
                  textTransform: 'uppercase'
                }}>
                  Last Updated
                </th>
                <th style={{
                  padding: '8px 10px',
                  textAlign: 'left',
                  fontSize: '11px',
                  fontWeight: '600',
                  color: isDarkMode ? '#94a3b8' : '#64748b',
                  textTransform: 'uppercase'
                }}>
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredContent.length > 0 ? (
                filteredContent.slice(0, 3).map((item) => {
                  const statusColors = getStatusColor(item.status)
                  return (
                    <tr
                      key={item.id}
                      style={{
                        borderBottom: isDarkMode ? '1px solid #334155' : '1px solid #e2e8f0'
                      }}
                    >
                      <td style={{
                        padding: '8px 10px',
                        fontSize: '12px',
                        color: isDarkMode ? '#f1f5f9' : '#0f172a',
                        fontWeight: '500'
                      }}>
                        {item.title}
                      </td>
                      <td style={{
                        padding: '8px 10px',
                        fontSize: '12px',
                        color: isDarkMode ? '#94a3b8' : '#64748b'
                      }}>
                        {item.type}
                      </td>
                      <td style={{
                        padding: '8px 10px',
                        fontSize: '12px',
                        color: isDarkMode ? '#94a3b8' : '#64748b'
                      }}>
                        {item.author}
                      </td>
                      <td style={{
                        padding: '8px 10px',
                        fontSize: '12px',
                        color: isDarkMode ? '#94a3b8' : '#64748b'
                      }}>
                        {item.category}
                      </td>
                      <td style={{
                        padding: '8px 10px'
                      }}>
                        <span style={{
                          padding: '4px 8px',
                          background: statusColors.bg,
                          color: statusColors.text,
                          borderRadius: '6px',
                          fontSize: '11px',
                          fontWeight: '600'
                        }}>
                          {item.status}
                        </span>
                      </td>
                      <td style={{
                        padding: '8px 10px',
                        fontSize: '12px',
                        color: isDarkMode ? '#94a3b8' : '#64748b'
                      }}>
                        {item.lastUpdated}
                      </td>
                      <td style={{
                        padding: '8px 10px'
                      }}>
                        <button style={{
                          padding: '6px',
                          background: 'transparent',
                          border: 'none',
                          cursor: 'pointer',
                          borderRadius: '6px',
                          transition: 'background 0.2s ease'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = isDarkMode ? '#334155' : '#f1f5f9'
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = 'transparent'
                        }}>
                          <MoreHorizontal style={{ width: '16px', height: '16px', color: '#64748b' }} />
                        </button>
                      </td>
                    </tr>
                  )
                })
              ) : (
                <tr>
                  <td colSpan="7" style={{
                    padding: '32px',
                    textAlign: 'center',
                    fontSize: '13px',
                    color: isDarkMode ? '#94a3b8' : '#64748b'
                  }}>
                    No content found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pending Tasks and Recent Activity */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))',
        gap: '24px',
        marginBottom: '32px'
      }}>
        {/* Active & Scheduled Ads */}
        <div style={{
          background: isDarkMode ? '#1e293b' : 'white',
          borderRadius: '16px',
          padding: '16px',
          border: isDarkMode ? '1px solid #334155' : '1px solid #e2e8f0'
        }}>
          <h2 style={{
            fontSize: '16px',
            fontWeight: '700',
            color: isDarkMode ? '#f1f5f9' : '#0f172a',
            marginBottom: '12px'
          }}>
            Active & Scheduled Ads
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {activeAds.length > 0 ? (
              activeAds.map((ad) => {
                const start = ad.start_date || ad.startDate
                const end = ad.end_date || ad.endDate
                const isScheduled = start && new Date(start) > new Date()
                return (
                  <div
                    key={ad.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 12px',
                      background: isDarkMode ? '#0f172a' : '#f8fafc',
                      borderRadius: '8px',
                      border: isDarkMode ? '1px solid #334155' : '1px solid #e2e8f0'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                      <div style={{
                        width: '30px',
                        height: '30px',
                        background: isScheduled ? '#dbeafe' : '#dcfce7',
                        borderRadius: '8px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0
                      }}>
                        <ImageIcon style={{ width: '15px', height: '15px', color: isScheduled ? '#1d4ed8' : '#166534' }} />
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <p style={{
                          fontSize: '13px',
                          fontWeight: '600',
                          color: isDarkMode ? '#f1f5f9' : '#0f172a',
                          marginBottom: '2px',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap'
                        }}>
                          {ad.title || ad.campaign_name || 'Advertisement'}
                        </p>
                        <p style={{
                          fontSize: '11px',
                          color: isDarkMode ? '#94a3b8' : '#64748b',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap'
                        }}>
                          {ad.advertiser_name || ad.advertiser || '-'}
                          {start ? ` · ${new Date(start).toLocaleDateString()}` : ''}
                          {end ? ` → ${new Date(end).toLocaleDateString()}` : ''}
                        </p>
                      </div>
                    </div>
                    <span style={{
                      padding: '3px 8px',
                      borderRadius: '10px',
                      fontSize: '10px',
                      fontWeight: '600',
                      flexShrink: 0,
                      background: isScheduled
                        ? (isDarkMode ? 'rgba(59, 130, 246, 0.15)' : '#eff6ff')
                        : (isDarkMode ? 'rgba(16, 185, 129, 0.15)' : '#ecfdf5'),
                      color: isScheduled ? '#2563eb' : '#059669'
                    }}>
                      {isScheduled ? 'Scheduled' : 'Active'}
                    </span>
                  </div>
                )
              })
            ) : (
              <div style={{
                padding: '32px',
                textAlign: 'center',
                fontSize: '13px',
                color: isDarkMode ? '#94a3b8' : '#64748b'
              }}>
                <CheckCircle style={{
                  width: '48px',
                  height: '48px',
                  color: '#10b981',
                  marginBottom: '12px',
                  margin: '0 auto 12px'
                }} />
                No active or scheduled ads
              </div>
            )}
          </div>
        </div>

        {/* Recent Activity */}
        <div style={{
          background: isDarkMode ? '#1e293b' : 'white',
          borderRadius: '16px',
          padding: '16px',
          border: isDarkMode ? '1px solid #334155' : '1px solid #e2e8f0'
        }}>
          <h2 style={{
            fontSize: '16px',
            fontWeight: '700',
            color: isDarkMode ? '#f1f5f9' : '#0f172a',
            marginBottom: '12px'
          }}>
            Recent Activity
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {recentActivity.length > 0 ? (
              recentActivity.map((activity) => (
                <div
                  key={activity.id}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '10px',
                    padding: '8px 10px',
                    background: isDarkMode ? '#0f172a' : '#f8fafc',
                    borderRadius: '8px',
                    border: isDarkMode ? '1px solid #334155' : '1px solid #e2e8f0'
                  }}
                >
                  <div style={{
                    width: '30px',
                    height: '30px',
                    background: '#f5f3ff',
                    borderRadius: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}>
                    <activity.icon style={{ width: '15px', height: '15px', color: '#8b5cf6' }} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{
                      fontSize: '12px',
                      fontWeight: '500',
                      color: isDarkMode ? '#f1f5f9' : '#0f172a',
                      marginBottom: '2px',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap'
                    }}>
                      {activity.description}
                    </p>
                    <p style={{
                      fontSize: '10px',
                      color: isDarkMode ? '#94a3b8' : '#64748b'
                    }}>
                      by {activity.user}
                    </p>
                  </div>
                  <span style={{
                    fontSize: '10px',
                    color: isDarkMode ? '#64748b' : '#94a3b8',
                    flexShrink: 0,
                    whiteSpace: 'nowrap'
                  }}>
                    {activity.time}
                  </span>
                </div>
              ))
            ) : (
              <div style={{
                padding: '32px',
                textAlign: 'center',
                fontSize: '13px',
                color: isDarkMode ? '#94a3b8' : '#64748b'
              }}>
                No recent activity
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Pending review items */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
        gap: '16px',
        marginBottom: '32px'
      }}>
      {/* Recent Member Registrations */}
      <div style={{
        background: isDarkMode ? '#1e293b' : 'white',
        borderRadius: '12px',
        padding: '12px 14px',
        border: isDarkMode ? '1px solid #334155' : '1px solid #e2e8f0',
        marginBottom: 0
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '10px',
          flexWrap: 'wrap',
          gap: '10px'
        }}>
          <h2 style={{
            fontSize: '14px',
            fontWeight: '700',
            color: isDarkMode ? '#f1f5f9' : '#0f172a'
          }}>
            Recent Member Registrations
          </h2>
          <span style={{
            fontSize: '11px',
            color: isDarkMode ? '#94a3b8' : '#64748b'
          }}>
            Latest signups across CMS and website
          </span>
        </div>

        {recentRegistrations.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {recentRegistrations.map((member, index) => (
              <div
                key={`${member.source}-${member.id}`}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '8px 0',
                  borderBottom: index < recentRegistrations.length - 1
                    ? (isDarkMode ? '1px solid rgba(51, 65, 85, 0.5)' : '1px solid #f1f5f9')
                    : 'none'
                }}
              >
                <div style={{
                  width: '30px',
                  height: '30px',
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #7c3aed 0%, #4f46e5 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  color: 'white',
                  fontSize: '12px',
                  fontWeight: '600'
                }}>
                  {(member.name || member.email || '?').charAt(0).toUpperCase()}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{
                    fontSize: '13px',
                    fontWeight: '600',
                    color: isDarkMode ? '#f1f5f9' : '#0f172a',
                    margin: 0,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}>
                    {member.name || 'Unknown'}
                  </p>
                  <p style={{
                    fontSize: '11px',
                    color: isDarkMode ? '#94a3b8' : '#64748b',
                    margin: '1px 0 0',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}>
                    {member.email || '-'}
                  </p>
                </div>
                <span style={{
                  padding: '2px 8px',
                  borderRadius: '10px',
                  fontSize: '10px',
                  fontWeight: '500',
                  background: member.source === 'site'
                    ? (isDarkMode ? 'rgba(16, 185, 129, 0.15)' : '#ecfdf5')
                    : (isDarkMode ? 'rgba(124, 58, 237, 0.15)' : '#f5f3ff'),
                  color: member.source === 'site' ? '#059669' : '#7c3aed',
                  flexShrink: 0
                }}>
                  {member.source === 'site' ? 'Website' : 'CMS'}
                </span>
                <span style={{
                  fontSize: '10px',
                  color: isDarkMode ? '#64748b' : '#94a3b8',
                  flexShrink: 0,
                  whiteSpace: 'nowrap'
                }}>
                  {timeAgo(member.created_at)}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div style={{
            padding: '32px',
            textAlign: 'center',
            fontSize: '13px',
            color: isDarkMode ? '#94a3b8' : '#64748b'
          }}>
            No recent registrations
          </div>
        )}
      </div>

      {/* Pending Writer Applications */}
      <div style={{
        background: isDarkMode ? '#1e293b' : 'white',
        borderRadius: '12px',
        padding: '12px 14px',
        border: isDarkMode ? '1px solid #334155' : '1px solid #e2e8f0',
        marginBottom: 0
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '10px',
          flexWrap: 'wrap',
          gap: '10px'
        }}>
          <h2 style={{
            fontSize: '14px',
            fontWeight: '700',
            color: isDarkMode ? '#f1f5f9' : '#0f172a'
          }}>
            Pending Writer Applications
          </h2>
          <button
            onClick={() => navigate('/dashboard/pitch-applications')}
            style={{
              padding: '6px 14px',
              background: 'transparent',
              border: isDarkMode ? '1px solid #334155' : '1px solid #e2e8f0',
              borderRadius: '8px',
              fontSize: '12px',
              fontWeight: '500',
              color: isDarkMode ? '#94a3b8' : '#64748b',
              cursor: 'pointer'
            }}
          >
            View all
          </button>
        </div>

        {pendingApplications.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {pendingApplications.map((app, index) => (
              <div
                key={app.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '8px 0',
                  borderBottom: index < pendingApplications.length - 1
                    ? (isDarkMode ? '1px solid rgba(51, 65, 85, 0.5)' : '1px solid #f1f5f9')
                    : 'none'
                }}
              >
                <div style={{
                  width: '30px',
                  height: '30px',
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  color: 'white',
                  fontSize: '12px',
                  fontWeight: '600'
                }}>
                  {(app.full_name || app.email || '?').charAt(0).toUpperCase()}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{
                    fontSize: '13px',
                    fontWeight: '600',
                    color: isDarkMode ? '#f1f5f9' : '#0f172a',
                    margin: 0,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}>
                    {app.full_name || 'Unknown'}
                  </p>
                  <p style={{
                    fontSize: '11px',
                    color: isDarkMode ? '#94a3b8' : '#64748b',
                    margin: '1px 0 0',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}>
                    {app.email || '-'}{app.location ? ` · ${app.location}` : ''}
                  </p>
                </div>
                <span style={{
                  padding: '2px 8px',
                  borderRadius: '10px',
                  fontSize: '10px',
                  fontWeight: '500',
                  background: isDarkMode ? 'rgba(245, 158, 11, 0.15)' : '#fffbeb',
                  color: '#d97706',
                  flexShrink: 0
                }}>
                  {app.status || 'pending'}
                </span>
                <span style={{
                  fontSize: '10px',
                  color: isDarkMode ? '#64748b' : '#94a3b8',
                  flexShrink: 0,
                  whiteSpace: 'nowrap'
                }}>
                  {timeAgo(app.created_at)}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div style={{
            padding: '32px',
            textAlign: 'center',
            fontSize: '13px',
            color: isDarkMode ? '#94a3b8' : '#64748b'
          }}>
            No pending writer applications
          </div>
        )}
      </div>

      {/* Pending Marketplace Listings */}
      <div style={{
        background: isDarkMode ? '#1e293b' : 'white',
        borderRadius: '12px',
        padding: '12px 14px',
        border: isDarkMode ? '1px solid #334155' : '1px solid #e2e8f0',
        marginBottom: 0
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '10px',
          flexWrap: 'wrap',
          gap: '10px'
        }}>
          <h2 style={{
            fontSize: '14px',
            fontWeight: '700',
            color: isDarkMode ? '#f1f5f9' : '#0f172a'
          }}>
            Pending Marketplace Listings
          </h2>
          <button
            onClick={() => navigate('/dashboard/listings')}
            style={{
              padding: '6px 14px',
              background: 'transparent',
              border: isDarkMode ? '1px solid #334155' : '1px solid #e2e8f0',
              borderRadius: '8px',
              fontSize: '12px',
              fontWeight: '500',
              color: isDarkMode ? '#94a3b8' : '#64748b',
              cursor: 'pointer'
            }}
          >
            View all
          </button>
        </div>

        {pendingListings.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {pendingListings.map((listing, index) => {
              const sellerName = [listing.first_name, listing.last_name].filter(Boolean).join(' ') || listing.username || listing.user_email || 'Unknown'
              const onSale = listing.sale_price != null && listing.price != null && Number(listing.sale_price) < Number(listing.price)
              const effectivePrice = onSale ? listing.sale_price : listing.price
              const price = effectivePrice != null && effectivePrice !== ''
                ? `${listing.currency || 'KES'} ${Number(effectivePrice).toLocaleString()}${onSale ? ` (was ${listing.currency || 'KES'} ${Number(listing.price).toLocaleString()})` : ''}`
                : 'Free'
              return (
                <div
                  key={listing.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '8px 0',
                    borderBottom: index < pendingListings.length - 1
                      ? (isDarkMode ? '1px solid rgba(51, 65, 85, 0.5)' : '1px solid #f1f5f9')
                      : 'none'
                  }}
                >
                  <div style={{
                    width: '30px',
                    height: '30px',
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, #0ea5e9 0%, #0284c7 100%)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    color: 'white',
                    fontSize: '12px',
                    fontWeight: '600'
                  }}>
                    {(listing.title || '?').charAt(0).toUpperCase()}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{
                      fontSize: '13px',
                      fontWeight: '600',
                      color: isDarkMode ? '#f1f5f9' : '#0f172a',
                      margin: 0,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap'
                    }}>
                      {listing.title || 'Untitled listing'}
                    </p>
                    <p style={{
                      fontSize: '11px',
                      color: isDarkMode ? '#94a3b8' : '#64748b',
                      margin: '1px 0 0',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap'
                    }}>
                      {sellerName} · {listing.listing_type || 'listing'} · {price}
                    </p>
                  </div>
                  <span style={{
                    padding: '2px 8px',
                    borderRadius: '10px',
                    fontSize: '10px',
                    fontWeight: '500',
                    background: isDarkMode ? 'rgba(14, 165, 233, 0.15)' : '#f0f9ff',
                    color: '#0284c7',
                    flexShrink: 0
                  }}>
                    pending
                  </span>
                  <span style={{
                    fontSize: '10px',
                    color: isDarkMode ? '#64748b' : '#94a3b8',
                    flexShrink: 0,
                    whiteSpace: 'nowrap'
                  }}>
                    {timeAgo(listing.created_at)}
                  </span>
                </div>
              )
            })}
          </div>
        ) : (
          <div style={{
            padding: '32px',
            textAlign: 'center',
            fontSize: '13px',
            color: isDarkMode ? '#94a3b8' : '#64748b'
          }}>
            No pending marketplace listings
          </div>
        )}
      </div>
      </div>

      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  )
}
