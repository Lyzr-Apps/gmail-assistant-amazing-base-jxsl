'use client'

import React, { useState, useMemo } from 'react'
import {
  FiRefreshCw, FiTag, FiAlertTriangle, FiEdit, FiDownload,
  FiInbox, FiZap, FiClock, FiSearch, FiChevronDown, FiChevronUp
} from 'react-icons/fi'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'

interface Email {
  id: string
  threadId: string
  from: string
  to: string
  subject: string
  body: string
  snippet: string
  date: string
  category: string
  urgency: string
  draftReply: string
  status?: 'pending' | 'replied'
}

interface EmailSummary {
  total: number
  critical: number
  high: number
  medium: number
  low: number
  byCategory: {
    project: number
    technical: number
    administrative: number
    externalOutreach: number
    supportCustomer: number
  }
}

type CategoryFilter = 'All' | 'Project' | 'Technical' | 'Administrative' | 'External Outreach' | 'Support/Customer'

interface DashboardProps {
  emails: Email[]
  summary: EmailSummary | null
  processing: boolean
  processingStep: number
  onProcessInbox: (query: string, maxResults: number) => void
  onSelectEmail: (email: Email) => void
  error: string | null
}

const URGENCY_ORDER: Record<string, number> = { critical: 0, high: 1, medium: 2, low: 3 }

function getUrgencyColor(urgency: string) {
  switch (urgency?.toLowerCase()) {
    case 'critical': return 'bg-destructive text-destructive-foreground'
    case 'high': return 'bg-[hsl(31,100%,65%)] text-[hsl(231,18%,10%)]'
    case 'medium': return 'bg-[hsl(191,97%,70%)] text-[hsl(231,18%,10%)]'
    default: return 'bg-muted text-muted-foreground'
  }
}

function getUrgencyBorderColor(urgency: string) {
  switch (urgency?.toLowerCase()) {
    case 'critical': return 'border-l-destructive'
    case 'high': return 'border-l-[hsl(31,100%,65%)]'
    case 'medium': return 'border-l-[hsl(191,97%,70%)]'
    default: return 'border-l-muted'
  }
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

function relativeTime(dateStr: string) {
  if (!dateStr) return ''
  try {
    const now = Date.now()
    const then = new Date(dateStr).getTime()
    const diff = Math.max(0, now - then)
    const mins = Math.floor(diff / 60000)
    if (mins < 1) return 'Just now'
    if (mins < 60) return `${mins}m ago`
    const hrs = Math.floor(mins / 60)
    if (hrs < 24) return `${hrs}h ago`
    const days = Math.floor(hrs / 24)
    return `${days}d ago`
  } catch { return dateStr }
}

const CATEGORIES: CategoryFilter[] = ['All', 'Project', 'Technical', 'Administrative', 'External Outreach', 'Support/Customer']
const PROCESSING_STEPS = [
  { icon: FiDownload, label: 'Fetching emails from Gmail...' },
  { icon: FiTag, label: 'Classifying emails...' },
  { icon: FiAlertTriangle, label: 'Detecting urgency levels...' },
  { icon: FiEdit, label: 'Generating reply drafts...' },
]

export default function Dashboard({
  emails,
  summary,
  processing,
  processingStep,
  onProcessInbox,
  onSelectEmail,
  error,
}: DashboardProps) {
  const [query, setQuery] = useState('')
  const [maxResults, setMaxResults] = useState(20)
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('All')
  const [sortBy, setSortBy] = useState<'urgency' | 'date'>('urgency')
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({})

  const safeEmails = Array.isArray(emails) ? emails : []

  const filteredEmails = useMemo(() => {
    let result = safeEmails
    if (categoryFilter !== 'All') {
      result = result.filter((e) => e?.category?.toLowerCase() === categoryFilter.toLowerCase())
    }
    return result.sort((a, b) => {
      if (sortBy === 'urgency') {
        const aU = URGENCY_ORDER[a?.urgency?.toLowerCase() ?? 'low'] ?? 3
        const bU = URGENCY_ORDER[b?.urgency?.toLowerCase() ?? 'low'] ?? 3
        return aU - bU
      }
      return new Date(b?.date ?? 0).getTime() - new Date(a?.date ?? 0).getTime()
    })
  }, [safeEmails, categoryFilter, sortBy])

  const groupedByUrgency = useMemo(() => {
    const groups: Record<string, Email[]> = { Critical: [], High: [], Medium: [], Low: [] }
    filteredEmails.forEach((e) => {
      const key = e?.urgency ?? 'Low'
      const normalizedKey = key.charAt(0).toUpperCase() + key.slice(1).toLowerCase()
      if (groups[normalizedKey]) {
        groups[normalizedKey].push(e)
      } else {
        groups['Low'].push(e)
      }
    })
    return groups
  }, [filteredEmails])

  const toggleGroup = (key: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const getCategoryCount = (cat: CategoryFilter) => {
    if (cat === 'All') return safeEmails.length
    return safeEmails.filter((e) => e?.category?.toLowerCase() === cat.toLowerCase()).length
  }

  const draftsReady = safeEmails.filter((e) => e?.draftReply && e.draftReply.trim().length > 0).length

  return (
    <div className="flex flex-col h-full">
      {/* Top Action Bar */}
      <div className="p-4 border-b border-border">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
          <Button
            onClick={() => onProcessInbox(query, maxResults)}
            disabled={processing}
            className="gap-2 shadow-xl shadow-primary/20 font-semibold"
          >
            <FiRefreshCw className={cn('w-4 h-4', processing && 'animate-spin')} />
            {processing ? 'Processing...' : 'Process Inbox'}
          </Button>
          <div className="flex-1 flex gap-2 w-full sm:w-auto">
            <Input
              placeholder="e.g., from:client@company.com"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="bg-secondary/50 flex-1"
              disabled={processing}
            />
            <Input
              type="number"
              value={maxResults}
              onChange={(e) => setMaxResults(Math.max(1, parseInt(e.target.value) || 20))}
              className="bg-secondary/50 w-20"
              min={1}
              max={50}
              disabled={processing}
            />
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant={sortBy === 'urgency' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSortBy('urgency')}
              className="text-xs"
            >
              <FiAlertTriangle className="w-3 h-3 mr-1" />
              Urgency
            </Button>
            <Button
              variant={sortBy === 'date' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSortBy('date')}
              className="text-xs"
            >
              <FiClock className="w-3 h-3 mr-1" />
              Date
            </Button>
          </div>
        </div>
      </div>

      {/* Processing Overlay */}
      {processing && (
        <div className="p-6">
          <Card className="bg-card shadow-2xl shadow-black/30 border-primary/20">
            <CardContent className="p-6">
              <div className="text-center mb-6">
                <h3 className="text-lg font-bold mb-1">Processing Your Inbox</h3>
                <p className="text-sm text-muted-foreground">AI agents are analyzing your emails...</p>
              </div>
              <div className="space-y-4 max-w-md mx-auto">
                {PROCESSING_STEPS.map((step, i) => {
                  const Icon = step.icon
                  const isActive = i === processingStep
                  const isDone = i < processingStep
                  return (
                    <div key={i} className={cn('flex items-center gap-3 py-2 px-3 rounded-xl transition-all duration-300', isActive && 'bg-primary/10')}>
                      <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0', isDone ? 'bg-[hsl(135,94%,60%)]/20 text-[hsl(135,94%,60%)]' : isActive ? 'bg-primary/20 text-primary' : 'bg-secondary text-muted-foreground')}>
                        <Icon className={cn('w-4 h-4', isActive && 'animate-pulse')} />
                      </div>
                      <span className={cn('text-sm', isDone ? 'text-[hsl(135,94%,60%)]' : isActive ? 'text-primary font-medium' : 'text-muted-foreground')}>
                        {step.label}
                      </span>
                      {isActive && (
                        <div className="ml-auto flex gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" />
                          <span className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: '0.15s' }} />
                          <span className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: '0.3s' }} />
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Error */}
      {error && !processing && (
        <div className="px-4 pt-4">
          <Card className="bg-destructive/10 border-destructive/30">
            <CardContent className="p-4 flex items-center gap-3">
              <FiAlertTriangle className="w-5 h-5 text-destructive flex-shrink-0" />
              <div>
                <p className="text-sm font-medium text-destructive">Error Processing Inbox</p>
                <p className="text-xs text-destructive/80 mt-0.5">{error}</p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Stats Summary Bar */}
      {summary && !processing && (
        <div className="p-4 border-b border-border">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-2 text-sm">
              <FiInbox className="w-4 h-4 text-muted-foreground" />
              <span className="font-semibold">{summary.total ?? 0}</span>
              <span className="text-muted-foreground">emails</span>
            </div>
            <Separator orientation="vertical" className="h-5" />
            {(summary.critical ?? 0) > 0 && (
              <Badge className="bg-destructive text-destructive-foreground gap-1 text-xs">
                <FiZap className="w-3 h-3" />
                {summary.critical} Critical
              </Badge>
            )}
            {(summary.high ?? 0) > 0 && (
              <Badge className="bg-[hsl(31,100%,65%)] text-[hsl(231,18%,10%)] text-xs">
                {summary.high} High
              </Badge>
            )}
            {(summary.medium ?? 0) > 0 && (
              <Badge className="bg-[hsl(191,97%,70%)] text-[hsl(231,18%,10%)] text-xs">
                {summary.medium} Medium
              </Badge>
            )}
            {(summary.low ?? 0) > 0 && (
              <Badge className="bg-muted text-muted-foreground text-xs">
                {summary.low} Low
              </Badge>
            )}
            <Separator orientation="vertical" className="h-5" />
            <div className="flex items-center gap-1.5 text-xs text-[hsl(135,94%,60%)]">
              <FiEdit className="w-3 h-3" />
              <span>{draftsReady} drafts ready</span>
            </div>
          </div>
        </div>
      )}

      {/* Category Tabs */}
      {safeEmails.length > 0 && !processing && (
        <div className="px-4 pt-3 flex gap-1.5 flex-wrap">
          {CATEGORIES.map((cat) => {
            const count = getCategoryCount(cat)
            return (
              <Button
                key={cat}
                variant={categoryFilter === cat ? 'default' : 'outline'}
                size="sm"
                onClick={() => setCategoryFilter(cat)}
                className={cn('text-xs gap-1.5 h-8', categoryFilter === cat && 'shadow-lg shadow-primary/20')}
              >
                {cat}
                {count > 0 && (
                  <Badge variant="secondary" className="text-[9px] px-1 py-0 ml-0.5 h-4 min-w-[16px] flex items-center justify-center">
                    {count}
                  </Badge>
                )}
              </Button>
            )
          })}
        </div>
      )}

      {/* Email Queue */}
      <ScrollArea className="flex-1 px-4 pt-3 pb-4">
        {safeEmails.length === 0 && !processing && !error && (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-20 h-20 rounded-2xl bg-secondary flex items-center justify-center mb-5">
              <FiInbox className="w-9 h-9 text-muted-foreground" />
            </div>
            <h3 className="text-xl font-bold mb-2">Your inbox is clear</h3>
            <p className="text-sm text-muted-foreground max-w-xs mb-6">
              Click Process Inbox to fetch and categorize your emails with AI-powered analysis.
            </p>
            <div className="flex items-center gap-2 text-xs text-primary animate-bounce">
              <FiChevronUp className="w-4 h-4" />
              <span>Click &quot;Process Inbox&quot; above to get started</span>
            </div>
          </div>
        )}

        {safeEmails.length > 0 && !processing && (
          <div className="space-y-4">
            {Object.entries(groupedByUrgency).map(([urgency, group]) => {
              if (!Array.isArray(group) || group.length === 0) return null
              const isCollapsed = collapsedGroups[urgency] ?? false
              return (
                <div key={urgency}>
                  <button
                    className="flex items-center gap-2 mb-2 w-full text-left"
                    onClick={() => toggleGroup(urgency)}
                  >
                    <Badge className={cn('text-[10px] font-bold', getUrgencyColor(urgency))}>
                      {urgency}
                    </Badge>
                    <span className="text-xs text-muted-foreground">{group.length} email{group.length !== 1 ? 's' : ''}</span>
                    <div className="flex-1" />
                    {isCollapsed ? <FiChevronDown className="w-4 h-4 text-muted-foreground" /> : <FiChevronUp className="w-4 h-4 text-muted-foreground" />}
                  </button>
                  {!isCollapsed && (
                    <div className="space-y-2">
                      {group.map((email) => (
                        <Card
                          key={email?.id ?? Math.random().toString()}
                          className={cn(
                            'cursor-pointer transition-all duration-200 hover:shadow-xl hover:shadow-black/20 border-l-4 bg-card shadow-lg shadow-black/10',
                            getUrgencyBorderColor(email?.urgency ?? ''),
                            email?.status === 'replied' && 'opacity-60'
                          )}
                          onClick={() => onSelectEmail(email)}
                        >
                          <CardContent className="p-4">
                            <div className="flex items-start gap-3">
                              <div className="flex items-center justify-center w-9 h-9 rounded-full bg-primary/20 text-primary font-bold text-xs flex-shrink-0">
                                {email?.from?.[0]?.toUpperCase() ?? '?'}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between gap-2 mb-0.5">
                                  <span className="text-sm font-semibold truncate">{email?.from ?? 'Unknown'}</span>
                                  <span className="text-[10px] text-muted-foreground flex items-center gap-1 flex-shrink-0">
                                    <FiClock className="w-3 h-3" />
                                    {relativeTime(email?.date ?? '')}
                                  </span>
                                </div>
                                <p className="text-sm text-foreground truncate mb-1.5">{email?.subject ?? 'No Subject'}</p>
                                <div className="flex items-center gap-2 flex-wrap">
                                  <Badge variant="outline" className={cn('text-[9px]', getCategoryColor(email?.category ?? ''))}>
                                    {email?.category ?? 'N/A'}
                                  </Badge>
                                  {email?.draftReply && email.draftReply.trim().length > 0 && (
                                    <span className="flex items-center gap-1 text-[10px] text-[hsl(135,94%,60%)]">
                                      <span className="w-1.5 h-1.5 rounded-full bg-[hsl(135,94%,60%)]" />
                                      AI Draft Ready
                                    </span>
                                  )}
                                  {email?.status === 'replied' && (
                                    <span className="text-[10px] text-[hsl(135,94%,60%)] font-medium">Replied</span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}

        {/* Loading Skeletons */}
        {processing && (
          <div className="space-y-3 mt-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <Card key={i} className="bg-card shadow-lg shadow-black/10">
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <Skeleton className="w-9 h-9 rounded-full" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-1/3" />
                      <Skeleton className="h-4 w-2/3" />
                      <Skeleton className="h-3 w-1/4" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </ScrollArea>
    </div>
  )
}
