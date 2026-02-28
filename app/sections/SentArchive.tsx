'use client'

import React, { useState, useMemo } from 'react'
import { FiSearch, FiSend, FiCheck, FiClock, FiInbox } from 'react-icons/fi'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'

interface SentEmail {
  id: string
  threadId: string
  to: string
  subject: string
  category: string
  body: string
  sentAt: string
}

interface SentArchiveProps {
  sentEmails: SentEmail[]
}

function getCategoryColor(category: string) {
  switch (category?.toLowerCase()) {
    case 'project': return 'border-[hsl(265,89%,72%)] text-[hsl(265,89%,72%)]'
    case 'technical': return 'border-[hsl(191,97%,70%)] text-[hsl(191,97%,70%)]'
    case 'administrative': return 'border-[hsl(31,100%,65%)] text-[hsl(31,100%,65%)]'
    case 'external outreach': return 'border-[hsl(326,100%,68%)] text-[hsl(326,100%,68%)]'
    case 'support/customer': return 'border-[hsl(135,94%,60%)] text-[hsl(135,94%,60%)]'
    default: return 'border-muted-foreground text-muted-foreground'
  }
}

function formatDate(dateStr: string) {
  if (!dateStr) return ''
  try {
    const d = new Date(dateStr)
    return d.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
  } catch { return dateStr }
}

export default function SentArchive({ sentEmails }: SentArchiveProps) {
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const filtered = useMemo(() => {
    if (!Array.isArray(sentEmails)) return []
    if (!search.trim()) return sentEmails
    const q = search.toLowerCase()
    return sentEmails.filter(
      (e) =>
        (e?.to?.toLowerCase()?.includes(q)) ||
        (e?.subject?.toLowerCase()?.includes(q)) ||
        (e?.body?.toLowerCase()?.includes(q)) ||
        (e?.category?.toLowerCase()?.includes(q))
    )
  }, [sentEmails, search])

  const selectedEmail = useMemo(() => {
    if (!selectedId) return null
    return filtered.find((e) => e?.id === selectedId) ?? null
  }, [filtered, selectedId])

  if (!Array.isArray(sentEmails) || sentEmails.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full py-20 text-center">
        <div className="w-16 h-16 rounded-2xl bg-secondary flex items-center justify-center mb-4">
          <FiSend className="w-7 h-7 text-muted-foreground" />
        </div>
        <h3 className="text-lg font-semibold mb-2">No Sent Replies Yet</h3>
        <p className="text-sm text-muted-foreground max-w-xs">
          When you send replies using AI-generated drafts, they will appear here for your records.
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b border-border">
        <h2 className="text-lg font-bold mb-3 flex items-center gap-2">
          <FiSend className="w-5 h-5 text-primary" />
          Sent & Archive
        </h2>
        <div className="relative">
          <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search sent replies..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 bg-secondary/50"
          />
        </div>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-4 space-y-2">
          {filtered.map((email) => (
            <Card
              key={email?.id ?? Math.random().toString()}
              className={cn(
                'cursor-pointer transition-all duration-200 hover:shadow-xl hover:shadow-black/20 border',
                selectedId === email?.id
                  ? 'border-primary/40 bg-primary/5 shadow-xl shadow-black/20'
                  : 'border-border bg-card shadow-lg shadow-black/10'
              )}
              onClick={() => setSelectedId(selectedId === email?.id ? null : email?.id ?? null)}
            >
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <FiCheck className="w-3.5 h-3.5 text-[hsl(135,94%,60%)] flex-shrink-0" />
                      <span className="text-sm font-semibold truncate">{email?.to ?? 'Unknown'}</span>
                    </div>
                    <p className="text-sm text-foreground truncate mb-1">{email?.subject ?? 'No Subject'}</p>
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="outline" className={cn('text-[9px]', getCategoryColor(email?.category ?? ''))}>
                        {email?.category ?? 'N/A'}
                      </Badge>
                      <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                        <FiClock className="w-3 h-3" />
                        {formatDate(email?.sentAt ?? '')}
                      </span>
                    </div>
                  </div>
                </div>

                {selectedId === email?.id && (
                  <div className="mt-3 pt-3 border-t border-border">
                    <p className="text-xs text-muted-foreground mb-1">Reply Content:</p>
                    <p className="text-sm text-foreground whitespace-pre-wrap">{email?.body ?? ''}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}

          {filtered.length === 0 && search.trim() && (
            <div className="text-center py-10 text-muted-foreground">
              <FiInbox className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">No results matching &quot;{search}&quot;</p>
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  )
}
