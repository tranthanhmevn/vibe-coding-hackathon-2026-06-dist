'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { fetchMeetings, formatDate, fetchTags } from '@/lib/api'
import type { Meeting } from '@/lib/types'

export default function HomePage() {
  const [meetings, setMeetings] = useState<Meeting[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [selectedTag, setSelectedTag] = useState('')
  const [availableTags, setAvailableTags] = useState<string[]>([])
  const [loading, setLoading] = useState(false)

  // Debounce search input to avoid spamming the backend API
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchQuery)
    }, 300)
    return () => clearTimeout(handler)
  }, [searchQuery])

  // Fetch unique tags on mount
  useEffect(() => {
    fetchTags()
      .then(setAvailableTags)
      .catch((e) => console.error('Failed to fetch tags', e))
  }, [])

  // Fetch meetings on mount and when search or tag filter changes
  useEffect(() => {
    setLoading(true)
    fetchMeetings(debouncedSearch, selectedTag)
      .then((data) => {
        setMeetings(data)
        setError(null)
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [debouncedSearch, selectedTag])

  const clearSearch = () => {
    setSearchQuery('')
  }

  if (error) {
    return (
      <div className="text-red-600 p-4 bg-red-50 rounded-lg border border-red-100">
        Error: {error}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Search & Tag Filter Header Area */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Meetings</h1>
          <p className="text-sm text-gray-500">Track decisions, discussions, and project plans</p>
        </div>
        
        {/* Controls Container */}
        <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
          {/* Tag Filter Dropdown */}
          <div className="relative w-full sm:w-48">
            <select
              value={selectedTag}
              onChange={(e) => setSelectedTag(e.target.value)}
              className="block w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition-all duration-200 text-sm bg-white cursor-pointer text-gray-700 font-medium"
            >
              <option value="">All Tags</option>
              {availableTags.map((tag) => (
                <option key={tag} value={tag}>
                  {tag}
                </option>
              ))}
            </select>
          </div>

          {/* Modern Search Input Container */}
          <div className="relative w-full sm:w-80">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <input
              type="text"
              placeholder="Search in title or content..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="block w-full pl-10 pr-10 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition-all duration-200 text-sm placeholder-gray-400 bg-white"
            />
            {searchQuery && (
              <button
                onClick={clearSearch}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 transition-colors"
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>
        </div>
      </div>

      {loading && !meetings ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      ) : meetings && meetings.length === 0 ? (
        // Empty State Handler
        searchQuery || selectedTag ? (
          <div className="text-center py-16 bg-white border border-gray-100 rounded-xl shadow-sm">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-gray-50 text-gray-400 mb-4">
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-1">No results found</h3>
            <p className="text-sm text-gray-500 max-w-sm mx-auto mb-6">
              We couldn't find any meetings matching your criteria. Try adjusting your query or filters.
            </p>
            <div className="flex justify-center gap-3">
              {searchQuery && (
                <button
                  onClick={clearSearch}
                  className="inline-flex items-center px-4 py-2 border border-gray-200 rounded-lg shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 transition-colors"
                >
                  Clear Search
                </button>
              )}
              {selectedTag && (
                <button
                  onClick={() => setSelectedTag('')}
                  className="inline-flex items-center px-4 py-2 border border-gray-200 rounded-lg shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 transition-colors"
                >
                  Clear Tag Filter
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="text-center py-16 bg-white border border-gray-100 rounded-xl shadow-sm text-gray-500">
            No meetings yet. Create one to get started.
          </div>
        )
      ) : (
        /* Meetings List Container */
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden divide-y divide-gray-100">
          {meetings?.map((m) => (
            <Link
              key={m.id}
              href={`/meetings/${m.id}`}
              title={m.title}
              className="flex items-center justify-between px-6 py-4 hover:bg-gray-50 transition-colors group"
            >
              <div className="flex flex-col gap-1 min-w-0 pr-4">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    title={m.title}
                    className="font-medium text-gray-950 group-hover:text-blue-600 transition-colors truncate"
                  >
                    {m.title}
                  </span>
                  {m.tags && m.tags.length > 0 && (
                    <div className="flex gap-1.5 shrink-0">
                      {m.tags.map((tag) => (
                        <span
                          key={tag}
                          onClick={(e) => {
                            e.preventDefault()
                            e.stopPropagation()
                            setSelectedTag(tag)
                          }}
                          className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-100/70 hover:bg-blue-100 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                {m.body && (
                  <span className="text-sm text-gray-400 line-clamp-1">
                    {m.body.replace(/\n/g, ' ')}
                  </span>
                )}
              </div>
              <span className="text-sm text-gray-400 whitespace-nowrap">
                {formatDate(m.meetingDate)}
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
