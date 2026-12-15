import { useState, useEffect, useContext, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import {
  Bold, Italic, Strikethrough, Heading1, Heading2, Heading3,
  List, ListOrdered, Quote, Code, Minus, Undo2, Redo2,
  Image as ImageIcon, Eye, Settings2, X
} from 'lucide-react'
import api from '../services/api'
import { COUNTRIES } from '../lib/countries'
import { HeaderVisibilityContext, SidebarVisibilityContext, ThemeContext } from '../contexts/LayoutContexts'

const inputStyle = (isDarkMode) => ({
  width: '100%',
  padding: '10px 14px',
  background: isDarkMode ? '#0f172a' : '#f8fafc',
  border: isDarkMode ? '1px solid #334155' : '1px solid #e2e8f0',
  borderRadius: '10px',
  outline: 'none',
  fontSize: '14px',
  color: isDarkMode ? '#f1f5f9' : '#0f172a',
  transition: 'all 0.2s ease'
})

const labelStyle = (isDarkMode) => ({
  display: 'block',
  fontSize: '13px',
  fontWeight: '500',
  color: isDarkMode ? '#94a3b8' : '#374151',
  marginBottom: '6px'
})

export default function CreateStory() {
  const navigate = useNavigate()
  const { setHideHeader } = useContext(HeaderVisibilityContext)
  const { setHideSidebar } = useContext(SidebarVisibilityContext)
  const { isDarkMode } = useContext(ThemeContext)

  const [formData, setFormData] = useState({
    title: '',
    author_id: '',
    category: '',
    country: '',
    content: '',
    read_time: '5 min read',
    display_section: 'default',
    display_order: 0,
    priority: 0,
    display_start_date: '',
    display_end_date: ''
  })
  const [coverImages, setCoverImages] = useState(Array(8).fill(null))
  const [coverPreviews, setCoverPreviews] = useState(Array(8).fill(null))
  const [authors, setAuthors] = useState([])
  const [categories, setCategories] = useState([])
  const [showDetails, setShowDetails] = useState(false)
  const [showPreview, setShowPreview] = useState(false)
  const [previewHtml, setPreviewHtml] = useState('')
  const [saving, setSaving] = useState(false)
  const [wordCount, setWordCount] = useState(0)

  useEffect(() => {
    setHideHeader(false)
    setHideSidebar(false)
  }, [setHideHeader, setHideSidebar])

  useEffect(() => {
    const fetchAuthors = async () => {
      try {
        const data = await api.get('/authors')
        setAuthors(data)
      } catch (error) {
        console.error('Failed to fetch authors:', error)
      }
    }
    fetchAuthors()
  }, [])

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const data = await api.get('/categories')
        setCategories(data)
      } catch (error) {
        console.error('Failed to fetch categories:', error)
      }
    }
    fetchCategories()
  }, [])

  const editor = useEditor({
    extensions: [StarterKit],
    content: '',
    editorProps: {
      attributes: {
        style: 'min-height: 55vh; padding: 8px 4px; outline: none; font-size: 17px; line-height: 1.8;'
      }
    },
    onUpdate: ({ editor }) => {
      const html = editor.getHTML()
      setFormData(prev => ({ ...prev, content: html }))
      updateWordCount(editor)
    },
  })

  const updateWordCount = (ed) => {
    try {
      setWordCount(ed.getText().split(/\s+/).filter(Boolean).length)
    } catch {
      // editor not ready
    }
  }

  const readMinutes = useMemo(() => Math.max(1, Math.ceil(wordCount / 200)), [wordCount])

  useEffect(() => {
    if (editor && !editor.isDestroyed && wordCount === 0) {
      updateWordCount(editor)
    }
  }, [editor, wordCount])

  const buildPreviewHtml = (content) => {
    if (!content) return ''
    try {
      const parser = new DOMParser()
      const doc = parser.parseFromString(content, 'text/html')
      const children = Array.from(doc.body.children)
      const images = coverPreviews.slice(1).filter(Boolean)

      if (images.length === 0 || children.length === 0) {
        return doc.body.innerHTML
      }

      const getPositions = (total, imageCount) => {
        if (imageCount === 0) return []
        if (imageCount === 1) return [Math.floor(total * 0.5)]
        if (imageCount === 2) return [Math.floor(total * 0.33), Math.floor(total * 0.66)]
        if (imageCount === 3) return [0, Math.floor(total * 0.5), Math.max(0, total - 2)]
        return [
          0,
          Math.floor(total * 0.35),
          Math.floor(total * 0.65),
          Math.max(0, total - 2)
        ].slice(0, imageCount)
      }

      const positions = getPositions(children.length, images.length)
      for (let i = images.length - 1; i >= 0; i--) {
        const el = children[positions[i]]
        if (!el) continue
        const img = doc.createElement('img')
        img.src = images[i]
        img.alt = `Story image ${i + 2}`
        img.className = i === images.length - 1
          ? 'pv-img-full'
          : (i % 2 === 0 ? 'pv-img-left' : 'pv-img-right')
        el.after(img)
      }

      return doc.body.innerHTML
    } catch {
      return content
    }
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleCoverImageChange = (index) => (e) => {
    const file = e.target.files[0]
    if (!file) return
    setCoverImages(prev => {
      const next = [...prev]
      next[index] = file
      return next
    })
    const reader = new FileReader()
    reader.onloadend = () => {
      setCoverPreviews(prev => {
        const next = [...prev]
        next[index] = reader.result
        return next
      })
    }
    reader.readAsDataURL(file)
  }

  const removeCoverImage = (index) => {
    setCoverImages(prev => {
      const next = [...prev]
      next[index] = null
      return next
    })
    setCoverPreviews(prev => {
      const next = [...prev]
      next[index] = null
      return next
    })
  }

  const toolbarButtons = [
    { icon: Bold, action: () => editor?.chain().focus().toggleBold().run(), isActive: editor?.isActive('bold'), title: 'Bold' },
    { icon: Italic, action: () => editor?.chain().focus().toggleItalic().run(), isActive: editor?.isActive('italic'), title: 'Italic' },
    { icon: Strikethrough, action: () => editor?.chain().focus().toggleStrike().run(), isActive: editor?.isActive('strike'), title: 'Strikethrough' },
    { divider: true },
    { icon: Heading1, action: () => editor?.chain().focus().toggleHeading({ level: 1 }).run(), isActive: editor?.isActive('heading', { level: 1 }), title: 'Heading 1' },
    { icon: Heading2, action: () => editor?.chain().focus().toggleHeading({ level: 2 }).run(), isActive: editor?.isActive('heading', { level: 2 }), title: 'Heading 2' },
    { icon: Heading3, action: () => editor?.chain().focus().toggleHeading({ level: 3 }).run(), isActive: editor?.isActive('heading', { level: 3 }), title: 'Heading 3' },
    { divider: true },
    { icon: List, action: () => editor?.chain().focus().toggleBulletList().run(), isActive: editor?.isActive('bulletList'), title: 'Bullet List' },
    { icon: ListOrdered, action: () => editor?.chain().focus().toggleOrderedList().run(), isActive: editor?.isActive('orderedList'), title: 'Numbered List' },
    { icon: Quote, action: () => editor?.chain().focus().toggleBlockquote().run(), isActive: editor?.isActive('blockquote'), title: 'Quote' },
    { icon: Code, action: () => editor?.chain().focus().toggleCodeBlock().run(), isActive: editor?.isActive('codeBlock'), title: 'Code Block' },
    { icon: Minus, action: () => editor?.chain().focus().setHorizontalRule().run(), title: 'Divider' },
    { divider: true },
    { icon: Undo2, action: () => editor?.chain().focus().undo().run(), isActive: false, title: 'Undo' },
    { icon: Redo2, action: () => editor?.chain().focus().redo().run(), isActive: false, title: 'Redo' },
  ]

  const handleCreateStory = async (status) => {
    if (!formData.title || formData.title.trim() === '') {
      alert('Please fill in the title field')
      return
    }
    if (!formData.author_id || formData.author_id === '') {
      alert('Please select an author')
      return
    }
    if (!formData.category || formData.category === '') {
      alert('Please select a category')
      return
    }
    if (!formData.content || formData.content.trim() === '' || formData.content === '<p></p>') {
      alert('Please add content to your story')
      return
    }

    setSaving(true)
    try {
      const formDataToSend = new FormData()
      formDataToSend.append('title', formData.title)
      formDataToSend.append('author_id', formData.author_id)
      formDataToSend.append('category', formData.category)
      formDataToSend.append('country', formData.country)
      formDataToSend.append('content', formData.content)
      formDataToSend.append('status', status)
      formDataToSend.append('read_time', `${readMinutes} min read`)
      formDataToSend.append('display_section', formData.display_section)
      formDataToSend.append('display_order', formData.display_order)
      formDataToSend.append('priority', formData.priority)
      if (formData.display_start_date) {
        formDataToSend.append('display_start_date', formData.display_start_date)
      }
      if (formData.display_end_date) {
        formDataToSend.append('display_end_date', formData.display_end_date)
      }
      const fieldNames = ['cover_image', 'cover_image_2', 'cover_image_3', 'cover_image_4', 'cover_image_5', 'cover_image_6', 'cover_image_7', 'cover_image_8']
      coverImages.forEach((file, i) => {
        if (file) formDataToSend.append(fieldNames[i], file)
      })

      await api.post('/stories', formDataToSend)
      alert('Story created successfully!')
      navigate('/dashboard/stories')
    } catch (error) {
      console.error('Failed to create story:', error)
      alert('Failed to create story: ' + error.message)
    } finally {
      setSaving(false)
    }
  }

  const cardStyle = {
    background: isDarkMode ? '#1e293b' : 'white',
    borderRadius: '16px',
    border: isDarkMode ? '1px solid #334155' : '1px solid #e2e8f0',
    boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)'
  }

  const editorTextColor = isDarkMode ? '#e2e8f0' : '#1e293b'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', padding: '24px', maxWidth: '1400px', margin: '0 auto', width: '100%' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '26px', fontWeight: 'bold', color: isDarkMode ? '#f1f5f9' : '#0f172a' }}>Write a Story</h1>
          <p style={{ color: isDarkMode ? '#94a3b8' : '#64748b', marginTop: '2px', fontSize: '14px' }}>
            {wordCount.toLocaleString()} words · {readMinutes} min read
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <button
            onClick={() => {
              if (!showPreview && editor && !editor.isDestroyed) {
                try {
                  const html = editor.getHTML()
                  setFormData(prev => ({ ...prev, content: html }))
                  setPreviewHtml(buildPreviewHtml(html))
                } catch {
                  setPreviewHtml(buildPreviewHtml(formData.content))
                }
              }
              setShowPreview(!showPreview)
            }}
            style={{
              display: 'flex', alignItems: 'center', gap: '6px',
              padding: '8px 14px',
              background: showPreview ? (isDarkMode ? '#334155' : '#e2e8f0') : 'transparent',
              border: isDarkMode ? '1px solid #334155' : '1px solid #e2e8f0',
              borderRadius: '10px',
              cursor: 'pointer',
              fontSize: '13px',
              fontWeight: '500',
              color: isDarkMode ? '#cbd5e1' : '#475569'
            }}
          >
            <Eye size={15} /> Preview
          </button>
          <button
            onClick={() => setShowDetails(!showDetails)}
            style={{
              display: 'flex', alignItems: 'center', gap: '6px',
              padding: '8px 14px',
              background: showDetails ? (isDarkMode ? '#334155' : '#e2e8f0') : 'transparent',
              border: isDarkMode ? '1px solid #334155' : '1px solid #e2e8f0',
              borderRadius: '10px',
              cursor: 'pointer',
              fontSize: '13px',
              fontWeight: '500',
              color: isDarkMode ? '#cbd5e1' : '#475569'
            }}
          >
            <Settings2 size={15} /> Details
          </button>
          <button
            onClick={() => navigate('/dashboard/stories')}
            style={{
              padding: '8px 16px',
              background: 'transparent',
              border: isDarkMode ? '1px solid #334155' : '1px solid #e2e8f0',
              borderRadius: '10px',
              cursor: 'pointer',
              fontSize: '13px',
              fontWeight: '500',
              color: isDarkMode ? '#94a3b8' : '#64748b'
            }}
          >
            Cancel
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: showDetails ? '1fr 340px' : '1fr', gap: '20px', alignItems: 'start' }}>
        {/* Writing surface */}
        <div style={{ ...cardStyle, padding: '32px 40px', overflow: 'hidden' }}>
          <input
            type="text"
            value={formData.title}
            onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
            placeholder="Untitled story"
            style={{
              width: '100%',
              border: 'none',
              outline: 'none',
              background: 'transparent',
              fontSize: '34px',
              fontWeight: 'bold',
              color: isDarkMode ? '#f1f5f9' : '#0f172a',
              marginBottom: '4px'
            }}
          />
          <div style={{ height: '1px', background: isDarkMode ? '#334155' : '#e2e8f0', margin: '12px 0 20px' }} />

          {/* Toolbar */}
          <div style={{
            display: showPreview ? 'none' : 'flex',
            alignItems: 'center',
            gap: '4px',
            flexWrap: 'wrap',
            padding: '8px 10px',
            marginBottom: '16px',
            background: isDarkMode ? '#0f172a' : '#f8fafc',
            border: isDarkMode ? '1px solid #334155' : '1px solid #e2e8f0',
            borderRadius: '12px'
          }}>
            {toolbarButtons.map((btn, i) => btn.divider ? (
              <div key={i} style={{ width: '1px', height: '20px', background: isDarkMode ? '#334155' : '#e2e8f0', margin: '0 6px' }} />
            ) : (
              <button
                key={i}
                onClick={btn.action}
                title={btn.title}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '34px',
                  height: '34px',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  background: btn.isActive ? (isDarkMode ? '#4f46e5' : '#ede9fe') : 'transparent',
                  color: btn.isActive ? (isDarkMode ? '#fff' : '#7c3aed') : (isDarkMode ? '#94a3b8' : '#64748b'),
                  transition: 'all 0.15s ease'
                }}
                onMouseEnter={(e) => { if (!btn.isActive) e.currentTarget.style.background = isDarkMode ? '#334155' : '#e2e8f0' }}
                onMouseLeave={(e) => { if (!btn.isActive) e.currentTarget.style.background = 'transparent' }}
              >
                <btn.icon size={16} />
              </button>
            ))}
          </div>

          {/* Editor (kept mounted) + Preview */}
          <div style={{ display: showPreview ? 'none' : 'block' }}>
            <EditorContent editor={editor} />
          </div>
          {showPreview && (
            <div
              className="story-preview"
              style={{
                minHeight: '55vh',
                fontSize: '17px',
                lineHeight: '1.8',
                color: editorTextColor,
                padding: '8px 4px'
              }}
            >
              {coverPreviews[0] && (
                <img
                  src={coverPreviews[0]}
                  alt="Cover"
                  style={{ width: '100%', maxHeight: '420px', objectFit: 'cover', borderRadius: '12px', marginBottom: '24px', display: 'block' }}
                />
              )}
              <div className="story-preview-body" dangerouslySetInnerHTML={{ __html: previewHtml || '<p style="color:#94a3b8">Nothing to preview yet.</p>' }} />
            </div>
          )}

          {/* Footer stats + actions */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginTop: '24px',
            paddingTop: '16px',
            borderTop: isDarkMode ? '1px solid #334155' : '1px solid #e2e8f0',
            flexWrap: 'wrap',
            gap: '12px'
          }}>
            <span style={{ fontSize: '13px', color: isDarkMode ? '#64748b' : '#94a3b8' }}>
              {wordCount.toLocaleString()} words · ~{readMinutes} min read
            </span>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                onClick={() => handleCreateStory('draft')}
                disabled={saving}
                style={{
                  padding: '10px 20px',
                  background: 'transparent',
                  border: isDarkMode ? '1px solid #334155' : '1px solid #e2e8f0',
                  borderRadius: '10px',
                  cursor: saving ? 'not-allowed' : 'pointer',
                  fontSize: '14px',
                  fontWeight: '500',
                  color: isDarkMode ? '#94a3b8' : '#64748b',
                  opacity: saving ? 0.6 : 1
                }}
              >
                Save as Draft
              </button>
              <button
                onClick={() => handleCreateStory('published')}
                disabled={saving}
                style={{
                  padding: '10px 20px',
                  background: 'linear-gradient(135deg, #7c3aed 0%, #4f46e5 100%)',
                  border: 'none',
                  borderRadius: '10px',
                  cursor: saving ? 'not-allowed' : 'pointer',
                  fontSize: '14px',
                  fontWeight: '500',
                  color: 'white',
                  boxShadow: '0 4px 12px rgba(124, 58, 237, 0.3)',
                  opacity: saving ? 0.7 : 1
                }}
              >
                {saving ? 'Saving...' : 'Publish'}
              </button>
            </div>
          </div>
        </div>

        {/* Details sidebar */}
        {showDetails && (
          <div style={{ ...cardStyle, padding: '20px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <h2 style={{ fontSize: '15px', fontWeight: '600', color: isDarkMode ? '#e2e8f0' : '#0f172a', margin: 0 }}>Story Details</h2>

            <div>
              <label style={labelStyle(isDarkMode)}>Author</label>
              <select name="author_id" value={formData.author_id} onChange={handleInputChange} style={{ ...inputStyle(isDarkMode), cursor: 'pointer' }}>
                <option value="">Select author...</option>
                {authors.map(author => (
                  <option key={author.id} value={author.id}>{author.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label style={labelStyle(isDarkMode)}>Category</label>
              <select name="category" value={formData.category} onChange={handleInputChange} style={{ ...inputStyle(isDarkMode), cursor: 'pointer' }}>
                <option value="">Select category...</option>
                {categories.map(category => (
                  <option key={category.id} value={category.name}>{category.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label style={labelStyle(isDarkMode)}>Country</label>
              <select name="country" value={formData.country} onChange={handleInputChange} style={{ ...inputStyle(isDarkMode), cursor: 'pointer' }}>
                <option value="">Select country...</option>
                {formData.country && !COUNTRIES.includes(formData.country) && (
                  <option value={formData.country}>{formData.country}</option>
                )}
                {COUNTRIES.map(country => (
                  <option key={country} value={country}>{country}</option>
                ))}
              </select>
            </div>

            <div>
              <label style={labelStyle(isDarkMode)}>Display Section</label>
              <select name="display_section" value={formData.display_section} onChange={handleInputChange} style={{ ...inputStyle(isDarkMode), cursor: 'pointer' }}>
                <option value="default">Default</option>
                <option value="latest_stories">Latest Stories</option>
                <option value="must_read">Must Read</option>
                <option value="innovation">Innovation</option>
              </select>
            </div>

            <div style={{ height: '1px', background: isDarkMode ? '#334155' : '#e2e8f0' }} />

            <div>
              <label style={labelStyle(isDarkMode)}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><ImageIcon size={14} /> Cover Image</span>
              </label>
              <input type="file" accept="image/*" onChange={handleCoverImageChange(0)} style={{ ...inputStyle(isDarkMode), padding: '8px', fontSize: '12px', cursor: 'pointer' }} />
              {coverPreviews[0] && (
                <div style={{ position: 'relative', marginTop: '8px' }}>
                  <img src={coverPreviews[0]} alt="Cover preview" style={{ width: '100%', maxHeight: '180px', objectFit: 'cover', borderRadius: '8px' }} />
                  <button onClick={() => removeCoverImage(0)} style={{ position: 'absolute', top: '6px', right: '6px', background: 'rgba(0,0,0,0.6)', border: 'none', borderRadius: '50%', width: '24px', height: '24px', cursor: 'pointer', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <X size={14} />
                  </button>
                </div>
              )}
            </div>

            <div>
              <label style={labelStyle(isDarkMode)}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><ImageIcon size={14} /> Featured Images (2–8)</span>
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px' }}>
                {coverPreviews.slice(1).map((preview, i) => {
                  const index = i + 1
                  return (
                    <div key={index} style={{ position: 'relative' }}>
                      {preview ? (
                        <>
                          <img src={preview} alt={`Featured ${index + 1}`} style={{ width: '100%', height: '70px', objectFit: 'cover', borderRadius: '6px' }} />
                          <button onClick={() => removeCoverImage(index)} style={{ position: 'absolute', top: '3px', right: '3px', background: 'rgba(0,0,0,0.6)', border: 'none', borderRadius: '50%', width: '18px', height: '18px', cursor: 'pointer', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}>
                            <X size={11} />
                          </button>
                        </>
                      ) : (
                        <label style={{
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          width: '100%', height: '70px',
                          border: isDarkMode ? '1px dashed #334155' : '1px dashed #cbd5e1',
                          borderRadius: '6px', cursor: 'pointer',
                          color: isDarkMode ? '#475569' : '#94a3b8', fontSize: '18px'
                        }}>
                          +
                          <input type="file" accept="image/*" onChange={handleCoverImageChange(index)} style={{ display: 'none' }} />
                        </label>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        )}
      </div>

    </div>
  )
}
