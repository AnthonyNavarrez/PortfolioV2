import { useEffect, useMemo, useRef, useState } from 'react'
// Previous floating version: createMessageBlobs in '../lib/message-blobs'
import { createMessageBlocks, type MessageBlocksHandle } from '../lib/message-blocks'
import { supabase, type BlobRow } from '../lib/supabase'
import { useNavHeader, useNavSubHeader } from '../contexts/NavSidebarContext'
import './MessagePage.css'

// A phone screen can't hold as tall a pile
const MAX_BLOCKS = window.matchMedia('(max-width: 768px)').matches ? 10 : 30
const SESSION_KEY = 'blob-session-id'

function getSessionId() {
  let id = localStorage.getItem(SESSION_KEY)
  if (!id) { id = crypto.randomUUID(); localStorage.setItem(SESSION_KEY, id) }
  return id
}

export default function MessagePage() {
  const containerRef = useRef<HTMLDivElement>(null)
  const handleRef    = useRef<MessageBlocksHandle | null>(null)
  const sessionId    = useRef(getSessionId())
  const [count, setCount] = useState(0)
  const [loading, setLoading] = useState(true)

  const navCount = useMemo(() => (
    <span className="msg-nav-count">
      {count === 0 ? 'No messages yet' : `${count} message${count !== 1 ? 's' : ''} in the pile`}
    </span>
  ), [count])

  const navHint = useMemo(() => (
    <span className="msg-nav-hint">Click to add, drag to throw</span>
  ), [])

  useNavHeader(navCount)
  useNavSubHeader(navHint)

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    let alive = true

    const handle = createMessageBlocks(el, {
      maxBlocks: MAX_BLOCKS,
      onDrop: async ({ id: internalId, text, name, x, y, color }) => {
        setCount(c => Math.min(c + 1, MAX_BLOCKS))
        const { data, error } = await supabase
          .from('blobs')
          .insert({
            text,
            name: name ?? null,
            color,
            x_pct: x / el.clientWidth,
            y_pct: y / el.clientHeight,
            session_id: sessionId.current,
          })
          .select('id')
          .single()
        if (error) console.error('[blobs] insert failed:', error)
        if (data && handleRef.current) handleRef.current.linkDbId(internalId, data.id)
      },
      onEdit: async (dbId, { text, name, color }) => {
        const { error } = await supabase
          .from('blobs')
          .update({ text, name: name ?? null, color })
          .eq('id', dbId)
        if (error) console.error('[blobs] update failed:', error)
      },
    })
    handleRef.current = handle

    // Load persisted blobs
    supabase
      .from('blobs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(MAX_BLOCKS)
      .then(({ data, error }) => {
        if (!alive) return
        setLoading(false)
        if (error) console.error('[blobs] load failed:', error)
        if (!data) return
        ;[...data].reverse().forEach((row: BlobRow) => {
          const own = row.session_id === sessionId.current
          handle.add(row.text, row.x_pct * el.clientWidth, row.y_pct * el.clientHeight, row.color, row.name ?? undefined, true, own, row.id)
          setCount(c => Math.min(c + 1, MAX_BLOCKS))
        })
      })

    // Real-time: new blobs from other visitors
    const channel = supabase
      .channel('public:blobs')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'blobs' }, payload => {
        if (!alive) return
        const row = payload.new as BlobRow
        if (row.session_id === sessionId.current) return  // skip our own
        handle.add(row.text, row.x_pct * el.clientWidth, row.y_pct * el.clientHeight, row.color, row.name ?? undefined, true)
        setCount(c => Math.min(c + 1, MAX_BLOCKS))
      })
      .subscribe()

    return () => {
      alive = false
      handle.dispose()
      supabase.removeChannel(channel)
      handleRef.current = null
    }
  }, [])

  return (
    <div ref={containerRef} className="msg-page" data-cursor="blob-drop">
      <div className="msg-mobile-header">
        <span className="msg-nav-count">
          {count === 0 ? 'No messages yet' : `${count} message${count !== 1 ? 's' : ''} in the pile`}
        </span>
        <span className="msg-nav-hint">Tap to add, drag to throw</span>
      </div>
      {loading && (
        <div className="msg-empty" aria-hidden="true">
          <p className="msg-empty__title">Loading<span className="msg-loading-dots"><span>.</span><span>.</span><span>.</span></span></p>
        </div>
      )}
      {!loading && count === 0 && (
        <div className="msg-empty" aria-hidden="true">
          <p className="msg-empty__title">Click anywhere to drop a message</p>
          <p className="msg-empty__sub">Type it, press Enter, and it drops onto the pile.</p>
        </div>
      )}
    </div>
  )
}
