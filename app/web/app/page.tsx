'use client'

import { useEffect, useState, Suspense } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import { fetchMeetings, fetchTags, formatDate } from '@/lib/api'
import type { Meeting, Tag } from '@/lib/types'

function parseHighlight(text: string): React.ReactNode[] {
  const parts = text.split(/(<mark>.*?<\/mark>)/i)
  return parts.map((part, i) => {
    if (part.toLowerCase().startsWith('<mark>') && part.toLowerCase().endsWith('</mark>')) {
      const content = part.substring(6, part.length - 7)
      return <mark key={i} className="bg-yellow-200 font-semibold">{content}</mark>
    }
    return part
  })
}

function HomePageContent() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const searchParam = searchParams.get('search') || ''
  const tagParam = searchParams.get('tag') || ''
  const pageParam = parseInt(searchParams.get('page') || '1') || 1

  const [meetings, setMeetings] = useState<Meeting[] | null>(null)
  const [tags, setTags] = useState<Tag[]>([])
  const [total, setTotal] = useState(0)
  const [searchVal, setSearchVal] = useState(searchParam)
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    setSearchVal(searchParam)
  }, [searchParam])

  useEffect(() => {
    fetchTags()
      .then(setTags)
      .catch((err) => console.error('Error fetching tags:', err))
  }, [searchParam, tagParam])

  useEffect(() => {
    setIsLoading(true)
    fetchMeetings({
      search: searchParam || undefined,
      tag: tagParam || undefined,
      page: pageParam,
      limit: 5,
    })
      .then((data) => {
        setMeetings(data.meetings)
        setTotal(data.total)
        setError(null)
      })
      .catch((err) => {
        setError(err.message)
      })
      .finally(() => {
        setIsLoading(false)
      })
  }, [searchParam, tagParam, pageParam])

  const selectTag = (tagName: string | null) => {
    const params = new URLSearchParams(searchParams.toString())
    if (tagName) {
      params.set('tag', tagName)
    } else {
      params.delete('tag')
    }
    params.set('page', '1')
    router.push(`${pathname}?${params.toString()}`)
  }

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const params = new URLSearchParams(searchParams.toString())
    const trimmed = searchVal.trim()
    if (trimmed) {
      params.set('search', trimmed)
    } else {
      params.delete('search')
    }
    params.set('page', '1')
    router.push(`${pathname}?${params.toString()}`)
  }

  const clearSearch = () => {
    setSearchVal('')
    const params = new URLSearchParams(searchParams.toString())
    params.delete('search')
    params.set('page', '1')
    router.push(`${pathname}?${params.toString()}`)
  }

  const nextPage = () => {
    const params = new URLSearchParams(searchParams.toString())
    params.set('page', String(pageParam + 1))
    router.push(`${pathname}?${params.toString()}`)
  }

  const prevPage = () => {
    const params = new URLSearchParams(searchParams.toString())
    params.set('page', String(Math.max(1, pageParam - 1)))
    router.push(`${pathname}?${params.toString()}`)
  }

  if (error) return <div className="text-red-600">Error: {error}</div>

  return (
    <div className="flex flex-col md:flex-row gap-6 w-full container max-w-4xl mx-auto">
      {/* Tags Sidebar */}
      <aside className="w-full md:w-1/4 flex-shrink-0">
        <div className="bg-white p-4 rounded border shadow-sm">
          <div className="flex items-center justify-between mb-3 border-b pb-2">
            <h2 className="font-semibold text-lg text-gray-800">Tags</h2>
            {tagParam && (
              <button
                onClick={() => selectTag(null)}
                className="text-xs text-blue-600 hover:underline"
              >
                Clear Filter
              </button>
            )}
          </div>
          <div className="flex flex-wrap md:flex-col gap-2">
            <button
              onClick={() => selectTag(null)}
              className={`px-3 py-1.5 text-left rounded text-sm font-medium transition-colors ${
                !tagParam
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
              }`}
            >
              All Tags
            </button>
            {tags.map((t) => (
              <button
                key={t.id}
                onClick={() => selectTag(t.name)}
                className={`px-3 py-1.5 text-left rounded text-sm font-medium transition-colors ${
                  tagParam === t.name
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                }`}
              >
                #{t.name}
              </button>
            ))}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <section className="flex-1 flex flex-col">
        {/* Search Bar */}
        <form onSubmit={handleSearchSubmit} className="flex gap-2 mb-4">
          <input
            type="text"
            placeholder="Search note bodies..."
            value={searchVal}
            onChange={(e) => setSearchVal(e.target.value)}
            className="flex-1 px-4 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-600 text-gray-900 bg-white"
          />
          <button
            type="submit"
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded font-medium transition-colors"
          >
            Search
          </button>
          {searchParam && (
            <button
              type="button"
              onClick={clearSearch}
              className="bg-gray-200 hover:bg-gray-300 text-gray-700 px-4 py-2 rounded font-medium transition-colors"
            >
              Clear
            </button>
          )}
        </form>

        {isLoading ? (
          <div className="py-12 text-center text-gray-500">Loading meetings...</div>
        ) : !meetings || meetings.length === 0 ? (
          <div className="text-center py-12 text-gray-500 bg-white rounded border shadow-sm">
            No meetings found.
          </div>
        ) : (
          <>
            {/* Meetings list */}
            <div className="bg-white rounded border shadow-sm divide-y min-w-0 w-full">
              {meetings.map((m) => (
                <div key={m.id} className="p-4 hover:bg-gray-50 flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <Link
                      href={`/meetings/${m.id}`}
                      className="font-semibold text-blue-600 hover:underline truncate mr-4 max-w-[70%]"
                      title={m.title}
                    >
                      {m.title}
                    </Link>
                    <span
                      className="text-xs text-gray-500 flex-shrink-0"
                      suppressHydrationWarning={true}
                    >
                      {formatDate(m.meetingDate)}
                    </span>
                  </div>

                  <p className="text-gray-600 text-sm break-words line-clamp-3">
                    {parseHighlight(m.body)}
                  </p>

                  {/* Render tag badges */}
                  {m.tags && m.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-1">
                      {m.tags.map((tag) => (
                        <span
                          key={tag.id}
                          className="bg-gray-100 text-gray-800 text-xs px-2.5 py-0.5 rounded-full font-medium"
                        >
                          #{tag.name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Pagination Controls */}
            <div className="flex items-center justify-between mt-4">
              <button
                onClick={prevPage}
                disabled={pageParam <= 1}
                className="px-4 py-2 border rounded bg-white hover:bg-gray-50 disabled:opacity-50 disabled:hover:bg-white text-sm font-medium text-gray-700 transition-colors"
              >
                Previous
              </button>
              <span className="text-sm text-gray-600">
                Page {pageParam} of {Math.ceil(total / 5) || 1}
              </span>
              <button
                onClick={nextPage}
                disabled={pageParam * 5 >= total}
                className="px-4 py-2 border rounded bg-white hover:bg-gray-50 disabled:opacity-50 disabled:hover:bg-white text-sm font-medium text-gray-700 transition-colors"
              >
                Next
              </button>
            </div>
          </>
        )}
      </section>
    </div>
  )
}

export default function HomePage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-gray-500">Loading...</div>}>
      <HomePageContent />
    </Suspense>
  )
}
