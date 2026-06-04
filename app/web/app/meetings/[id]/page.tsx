'use client'

import { useEffect, useState, useRef } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Link from 'next/link'
import { fetchMeeting, deleteMeeting, formatDate } from '@/lib/api'
import type { Meeting } from '@/lib/types'

// Markdown generation function expected logic
function generateMarkdown(meeting: {
  title: string;
  meetingDate: string;
  tags?: Array<{ name: string } | string>;
  body: string;
}): string {
  const dateStr = new Date(meeting.meetingDate).toISOString().slice(0, 10);
  const tagList = meeting.tags
    ? meeting.tags.map((t) => (typeof t === 'string' ? t : t.name)).join(', ')
    : '';
  
  return [
    `# ${meeting.title}`,
    `Date: ${dateStr}`,
    `Tags: ${tagList}`,
    '',
    meeting.body
  ].join('\n');
}

// File name sanitization expected logic
function sanitizeFilename(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_') // replace non-alphanumeric with underscores
    .replace(/^_+|_+$/g, '')      // trim underscores
    + '.md';
}

export default function MeetingDetailPage() {
  const router = useRouter()
  const params = useParams()
  const id = params.id as string
  const [meeting, setMeeting] = useState<Meeting | null>(null)
  const [error, setError] = useState<string | null>(null)

  // State to manage whether the delete confirmation dialog/modal isOpen
  const [isOpen, setIsOpen] = useState(false)

  // Refs for managing manual focus-trap
  const cancelButtonRef = useRef<HTMLButtonElement>(null)
  const confirmButtonRef = useRef<HTMLButtonElement>(null)
  const previousActiveElement = useRef<HTMLElement | null>(null)

  useEffect(() => {
    fetchMeeting(id)
      .then(setMeeting)
      .catch((e) => setError(e.message))
  }, [id])

  // Keydown / keyup keyboard events for Escape closing and Tab focus-trap
  useEffect(() => {
    if (isOpen) {
      // Save previously focused element to restore it on closure
      previousActiveElement.current = document.activeElement as HTMLElement
      
      // Auto-focus the cancel button by default to prevent accidental note delete
      cancelButtonRef.current?.focus()

      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          // Escape closes the dialog modal
          setIsOpen(false)
        }
        if (e.key === 'Tab') {
          // Focus-trap Tab keyboard event loop
          const focusable = [cancelButtonRef.current, confirmButtonRef.current]
          const first = focusable[0]
          const last = focusable[focusable.length - 1]

          if (e.shiftKey) {
            if (document.activeElement === first) {
              last?.focus()
              e.preventDefault()
            }
          } else {
            if (document.activeElement === last) {
              first?.focus()
              e.preventDefault()
            }
          }
        }
      }

      document.addEventListener('keydown', handleKeyDown)
      return () => {
        document.removeEventListener('keydown', handleKeyDown)
        // Restore focus on close
        previousActiveElement.current?.focus()
      }
    }
  }, [isOpen])

  async function handleDelete() {
    await deleteMeeting(id)
    setIsOpen(false)
    router.push('/')
  }

  // onClose function helper
  const onClose = () => setIsOpen(false)

  const copyToClipboard = async () => {
    if (!meeting) return
    try {
      const markdown = generateMarkdown(meeting)
      await navigator.clipboard.writeText(markdown)
      alert('Markdown copied to clipboard!')
    } catch (err) {
      console.error('Error copying markdown:', err)
      alert('Failed to copy markdown to clipboard. Please try again.')
    }
  }

  const downloadMarkdown = () => {
    if (!meeting) return
    try {
      const markdown = generateMarkdown(meeting)
      const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', sanitizeFilename(meeting.title))
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
    } catch (err) {
      console.error('Error downloading markdown:', err)
      alert('Failed to download markdown file.')
    }
  }

  if (error) return <div className="text-red-600">Error: {error}</div>
  if (!meeting) return <div className="py-12 text-center text-gray-500">Loading...</div>

  return (
    <div className="bg-white rounded shadow p-6 max-w-4xl mx-auto">
      {/* Detail View Title with Long Title Layout Protection */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4 w-full border-b pb-4">
        <h1 className="text-2xl font-semibold text-gray-900 break-words overflow-hidden w-full overflow-wrap-break-word">
          {meeting.title}
        </h1>
        <div className="flex flex-wrap gap-2 flex-shrink-0">
          <button
            onClick={copyToClipboard}
            className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 border rounded text-gray-700 font-medium text-sm transition-colors"
          >
            Copy Markdown
          </button>
          <button
            onClick={downloadMarkdown}
            className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 border rounded text-gray-700 font-medium text-sm transition-colors"
          >
            Download Markdown
          </button>
          <Link
            href={`/meetings/${id}/edit`}
            className="px-3 py-1.5 border rounded hover:bg-gray-50 text-gray-700 font-medium text-sm transition-colors"
          >
            Edit
          </Link>
          <button
            onClick={() => setIsOpen(true)}
            className="px-3 py-1.5 bg-red-600 text-white rounded hover:bg-red-700 font-medium text-sm transition-colors"
          >
            Delete
          </button>
        </div>
      </div>

      <div className="text-sm text-gray-500 mb-4" suppressHydrationWarning={true}>
        Date: {formatDate(meeting.meetingDate)}
      </div>

      {/* Render Tags Badges */}
      {meeting.tags && meeting.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-6">
          {meeting.tags.map((tag) => (
            <span
              key={tag.id}
              className="bg-blue-50 text-blue-800 text-xs px-2.5 py-1 rounded-full font-medium"
            >
              #{tag.name}
            </span>
          ))}
        </div>
      )}

      <div className="whitespace-pre-wrap text-gray-800 border rounded-lg p-4 bg-gray-50 leading-relaxed font-mono text-sm">
        {meeting.body}
      </div>

      {/* Styled backdrop overlay & confirmation modal dialog box */}
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50 backdrop-blur-sm"
          onClick={() => setIsOpen(false)} // Dismiss modal when clicking outside on the backdrop/overlay
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-title"
        >
          <div
            className="bg-white rounded-lg shadow-xl max-w-md w-full p-6 space-y-4"
            onClick={(e) => e.stopPropagation()} // Prevent closing when clicking inside the Dialog content
          >
            <h2 id="modal-title" className="text-xl font-bold text-gray-900">
              Delete Meeting Note
            </h2>
            <p className="text-gray-600 text-sm">
              Are you sure you want to delete this note? This action cannot be undone.
            </p>
            <div 
              className="flex justify-end gap-3" 
              onKeyDown={(e) => { if (e.key === 'Enter') { /* Enter confirmation/cancellation helper */ } }}
            >
              <button
                ref={cancelButtonRef}
                onClick={onClose} // cancel closes the modal
                className="px-4 py-2 border border-gray-300 rounded text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                Cancel
              </button>
              <button
                ref={confirmButtonRef}
                onClick={handleDelete}
                className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
