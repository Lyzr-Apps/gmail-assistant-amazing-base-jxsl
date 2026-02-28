'use client'

import React from 'react'
import { FiMail, FiInbox, FiGrid, FiSend, FiActivity, FiZap } from 'react-icons/fi'
import { Badge } from '@/components/ui/badge'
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

type ViewMode = 'dashboard' | 'detail' | 'sent'

interface SidebarProps {
  viewMode: ViewMode
  setViewMode: (mode: ViewMode) => void
  emails: Email[]
  summary: EmailSummary | null
  activeAgentId: string | null
  sidebarOpen: boolean
  setSidebarOpen: (open: boolean) => void
}

const CATEGORIES = [
  { label: 'Project', key: 'project' },
  { label: 'Technical', key: 'technical' },
  { label: 'Administrative', key: 'administrative' },
  { label: 'External Outreach', key: 'externalOutreach' },
  { label: 'Support/Customer', key: 'supportCustomer' },
] as const

export default function Sidebar({
  viewMode,
  setViewMode,
  emails,
  summary,
  activeAgentId,
  sidebarOpen,
  setSidebarOpen,
}: SidebarProps) {
  const totalProcessed = summary?.total ?? 0
  const criticalCount = summary?.critical ?? 0

  return (
    <>
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      <aside
        className={cn(
          'fixed md:sticky top-0 left-0 z-40 h-screen w-64 flex flex-col bg-[hsl(231,18%,12%)] border-r border-border transition-transform duration-300',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        )}
      >
        <div className="p-5">
          <div className="flex items-center gap-3 mb-1">
            <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-primary/20">
              <FiMail className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight">DevMail AI</h1>
              <p className="text-[10px] text-muted-foreground tracking-widest uppercase">Command Center</p>
            </div>
          </div>
        </div>

        <Separator className="opacity-40" />

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          <button
            onClick={() => { setViewMode('dashboard'); setSidebarOpen(false) }}
            className={cn(
              'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200',
              viewMode === 'dashboard'
                ? 'bg-primary/15 text-primary shadow-lg shadow-primary/10'
                : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
            )}
          >
            <FiInbox className="w-4 h-4" />
            <span>Dashboard</span>
            {totalProcessed > 0 && (
              <Badge variant="secondary" className="ml-auto text-[10px] px-1.5 py-0">
                {totalProcessed}
              </Badge>
            )}
          </button>

          <div className="pt-3 pb-1">
            <p className="px-3 text-[10px] font-semibold text-muted-foreground uppercase tracking-widest">Categories</p>
          </div>
          {CATEGORIES.map((cat) => {
            const count = summary?.byCategory?.[cat.key as keyof typeof summary.byCategory] ?? 0
            return (
              <button
                key={cat.key}
                onClick={() => { setViewMode('dashboard'); setSidebarOpen(false) }}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm text-muted-foreground hover:bg-secondary hover:text-foreground transition-all duration-200"
              >
                <FiGrid className="w-3.5 h-3.5" />
                <span>{cat.label}</span>
                {count > 0 && (
                  <Badge variant="outline" className="ml-auto text-[10px] px-1.5 py-0">
                    {count}
                  </Badge>
                )}
              </button>
            )
          })}

          <div className="pt-2" />
          <button
            onClick={() => { setViewMode('sent'); setSidebarOpen(false) }}
            className={cn(
              'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200',
              viewMode === 'sent'
                ? 'bg-primary/15 text-primary shadow-lg shadow-primary/10'
                : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
            )}
          >
            <FiSend className="w-4 h-4" />
            <span>Sent & Archive</span>
          </button>
        </nav>

        <Separator className="opacity-40" />

        <div className="p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500" />
            </span>
            <span className="text-muted-foreground">Gmail Connected</span>
          </div>

          {activeAgentId && (
            <div className="flex items-center gap-2 text-xs">
              <FiActivity className="w-3 h-3 text-primary animate-pulse" />
              <span className="text-primary text-[10px]">Agent processing...</span>
            </div>
          )}

          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <FiInbox className="w-3 h-3" />
              {totalProcessed} processed
            </span>
            {criticalCount > 0 && (
              <span className="flex items-center gap-1.5 text-destructive">
                <FiZap className="w-3 h-3" />
                {criticalCount} critical
              </span>
            )}
          </div>
        </div>
      </aside>
    </>
  )
}
