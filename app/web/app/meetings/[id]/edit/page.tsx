'use client'

import { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { fetchMeeting, updateMeeting, formatDate } from '@/lib/api'

export default function EditMeetingPage() {
  const router = useRouter()
  const params = useParams()
  const id = params.id as string
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [meetingDate, setMeetingDate] = useState('')
  const [tags, setTags] = useState<string[]>([])
  const [tagInput, setTagInput] = useState('')
  const [loaded, setLoaded] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    fetchMeeting(id).then((m) => {
      setTitle(m.title)
      setBody(m.body)
      setMeetingDate(formatDate(m.meetingDate))
      if (m.tags) {
        setTags(m.tags.map((t) => (typeof t === 'string' ? t : t.name)))
      }
      setLoaded(true)
    })
  }, [id])

  const handleTagInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value
    if (val.endsWith(',')) {
      const trimmed = val.slice(0, -1).trim()
      if (trimmed && !tags.includes(trimmed)) {
        setTags([...tags, trimmed])
      }
      setTagInput('')
    } else {
      setTagInput(val)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      const trimmed = tagInput.trim()
      if (trimmed && !tags.includes(trimmed)) {
        setTags([...tags, trimmed])
      }
      setTagInput('')
    }
  }

  const handleTagInputBlur = () => {
    const trimmed = tagInput.trim()
    if (trimmed && !tags.includes(trimmed)) {
      setTags([...tags, trimmed])
    }
    setTagInput('')
  }

  const removeTag = (indexToRemove: number) => {
    setTags(tags.filter((_, idx) => idx !== indexToRemove))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!meetingDate) {
      alert('Please select a date')
      return
    }
    setSubmitting(true)
    try {
      const parts = meetingDate.split('-')
      const year = parseInt(parts[0], 10)
      const month = parseInt(parts[1], 10)
      const day = parseInt(parts[2], 10)
      const localDate = new Date(year, month - 1, day)

      // Ensure tag from tagInput is added if the user hits submit without blurring
      let finalTags = [...tags]
      const trimmedInput = tagInput.trim().replace(/,/g, '')
      if (trimmedInput && !finalTags.includes(trimmedInput)) {
        finalTags.push(trimmedInput)
      }

      await updateMeeting(id, {
        title,
        body,
        meetingDate: localDate.toISOString(),
        tags: finalTags,
      })
      router.push(`/meetings/${id}`)
    } catch (err) {
      alert('Error updating meeting')
      setSubmitting(false)
    }
  }

  if (!loaded) return <div className="py-12 text-center text-gray-500">Loading...</div>

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded shadow p-6 space-y-4 max-w-2xl mx-auto"
    >
      <h1 className="text-2xl font-semibold text-gray-800">Edit Meeting</h1>
      
      <div>
        <label className="block text-sm font-medium mb-1 text-gray-700">Title</label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          className="w-full border rounded px-3 py-2 text-gray-900 bg-white"
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-1 text-gray-700">Date</label>
        <input
          type="date"
          value={meetingDate}
          onChange={(e) => setMeetingDate(e.target.value)}
          className="border rounded px-3 py-2 text-gray-900 bg-white"
          suppressHydrationWarning={true}
        />
      </div>

      {/* Tags Input Block */}
      <div>
        <label className="block text-sm font-medium mb-1 text-gray-700">Tags</label>
        <div className="flex flex-wrap gap-2 mb-2">
          {tags.map((tag, idx) => (
            <span
              key={idx}
              className="bg-blue-100 text-blue-800 text-xs px-2.5 py-1 rounded-full font-medium flex items-center gap-1"
            >
              #{tag}
              <button
                type="button"
                onClick={() => removeTag(idx)}
                className="text-blue-500 hover:text-blue-700 font-bold focus:outline-none"
              >
                &times;
              </button>
            </span>
          ))}
        </div>
        <input
          type="text"
          value={tagInput}
          onChange={handleTagInputChange}
          onKeyDown={handleKeyDown}
          onBlur={handleTagInputBlur}
          placeholder="Type tag and press Enter or comma"
          className="w-full border rounded px-3 py-2 text-gray-900 bg-white"
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-1 text-gray-700">Notes</label>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={10}
          required
          className="w-full border rounded px-3 py-2 text-gray-900 bg-white"
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50 transition-colors"
      >
        {submitting ? 'Updating...' : 'Update'}
      </button>
    </form>
  )
}
