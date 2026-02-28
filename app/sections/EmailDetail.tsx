'use client'

import React, { useState } from 'react'
import { FiArrowLeft, FiCpu, FiSend, FiRefreshCw, FiAlertCircle, FiCheck, FiClock, FiUser } from 'react-icons/fi'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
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

interface SentEmail {
  id: string
  threadId: string
  to: string
  subject: string
  category: string
  body: string
  sentAt: string
}

interface EmailDetailProps {
  email: Email
  onBack: () => void
  onSendReply: (threadId: string, replyBody: string) => Promise<boolean>
  onMarkReplied: (emailId: string, sentData: SentEmail) => void
  sendingReply: boolean
  sendError: string | null
}

function getUrgencyColor(urgency: string) {
  switch (urgency?.toLowerCase()) {
    case 'critical': return 'bg-destructive text-destructive-foreground'
    case 'high': return 'bg-[hsl(31,100%,65%)] text-[hsl(231,18%,10%)]'
    case 'medium': return 'bg-[hsl(191,97%,70%)] text-[hsl(231,18%,10%)]'
    default: return 'bg-muted text-muted-foreground'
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

function formatDate(dateStr: string) {
  if (!dateStr) return ''
  try {
    const d = new Date(dateStr)
    return d.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })
  } catch { return dateStr }
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) => i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part)
}

export default function EmailDetail({
  email,
  onBack,
  onSendReply,
  onMarkReplied,
  sendingReply,
  sendError,
}: EmailDetailProps) {
  const [draftReply, setDraftReply] = useState(email?.draftReply ?? '')
  const [confirmSend, setConfirmSend] = useState(false)
  const [sent, setSent] = useState(email?.status === 'replied')

  const handleSend = async () => {
    if (!confirmSend) {
      setConfirmSend(true)
      return
    }
    const success = await onSendReply(email?.threadId ?? '', draftReply)
    if (success) {
      setSent(true)
      setConfirmSend(false)
      onMarkReplied(email?.id ?? '', {
        id: email?.id ?? '',
        threadId: email?.threadId ?? '',
        to: email?.from ?? '',
        subject: email?.subject ?? '',
        category: email?.category ?? '',
        body: draftReply,
        sentAt: new Date().toISOString(),
      })
    } else {
      setConfirmSend(false)
    }
  }

  const senderInitial = email?.from?.[0]?.toUpperCase() ?? '?'
  const charCount = draftReply?.length ?? 0

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-3 p-4 border-b border-border">
        <Button variant="ghost" size="sm" onClick={onBack} className="gap-2">
          <FiArrowLeft className="w-4 h-4" />
          Back to Queue
        </Button>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-6 space-y-6 max-w-3xl mx-auto">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <Badge className={cn('text-[10px] font-bold', getUrgencyColor(email?.urgency ?? ''))}>
                {email?.urgency ?? 'Unknown'}
              </Badge>
              <Badge variant="outline" className={cn('text-[10px]', getCategoryColor(email?.category ?? ''))}>
                {email?.category ?? 'Uncategorized'}
              </Badge>
              {sent && (
                <Badge className="bg-[hsl(135,94%,60%)] text-[hsl(231,18%,10%)] text-[10px] gap-1">
                  <FiCheck className="w-3 h-3" /> Replied
                </Badge>
              )}
            </div>
            <h2 className="text-xl font-bold mb-4">{email?.subject ?? 'No Subject'}</h2>

            <div className="flex items-start gap-3 mb-4">
              <div className="flex items-center justify-center w-10 h-10 rounded-full bg-primary/20 text-primary font-bold text-sm flex-shrink-0">
                {senderInitial}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-sm">{email?.from ?? 'Unknown'}</span>
                  <FiUser className="w-3 h-3 text-muted-foreground" />
                </div>
                <div className="text-xs text-muted-foreground flex items-center gap-1.5 mt-0.5">
                  <span>To: {email?.to ?? 'N/A'}</span>
                </div>
                <div className="text-xs text-muted-foreground flex items-center gap-1.5 mt-0.5">
                  <FiClock className="w-3 h-3" />
                  <span>{formatDate(email?.date ?? '')}</span>
                </div>
              </div>
            </div>
          </div>

          <Separator />

          <Card className="bg-card shadow-xl shadow-black/20">
            <CardContent className="p-5">
              <div className="prose prose-sm max-w-none text-foreground">
                {renderMarkdown(email?.body ?? email?.snippet ?? 'No content available.')}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-card shadow-xl shadow-black/20 border-primary/20">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2">
                  <FiCpu className="w-4 h-4 text-primary" />
                  AI-Generated Reply
                </CardTitle>
                <Badge variant="outline" className="text-[10px] border-[hsl(135,94%,60%)] text-[hsl(135,94%,60%)]">
                  Friendly & Efficient
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <Textarea
                value={draftReply}
                onChange={(e) => setDraftReply(e.target.value)}
                rows={8}
                disabled={sent || sendingReply}
                className="bg-secondary/50 border-border text-sm font-sans resize-y min-h-[120px]"
                placeholder="AI draft reply will appear here..."
              />
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>{charCount} characters</span>
                {confirmSend && !sent && (
                  <span className="text-[hsl(31,100%,65%)] font-medium flex items-center gap-1.5">
                    <FiAlertCircle className="w-3.5 h-3.5" />
                    Click Send again to confirm
                  </span>
                )}
              </div>

              {sendError && (
                <div className="flex items-center gap-2 text-destructive text-sm p-3 bg-destructive/10 rounded-xl">
                  <FiAlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{sendError}</span>
                </div>
              )}

              {sent ? (
                <div className="flex items-center gap-2 text-[hsl(135,94%,60%)] text-sm p-3 bg-[hsl(135,94%,60%)]/10 rounded-xl">
                  <FiCheck className="w-4 h-4" />
                  <span>Reply sent successfully!</span>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <Button
                    onClick={handleSend}
                    disabled={sendingReply || !draftReply?.trim()}
                    className="gap-2 shadow-xl shadow-primary/20"
                  >
                    {sendingReply ? (
                      <>
                        <FiRefreshCw className="w-4 h-4 animate-spin" />
                        Sending...
                      </>
                    ) : (
                      <>
                        <FiSend className="w-4 h-4" />
                        {confirmSend ? 'Confirm Send' : 'Send Reply'}
                      </>
                    )}
                  </Button>
                  {confirmSend && (
                    <Button variant="ghost" size="sm" onClick={() => setConfirmSend(false)}>
                      Cancel
                    </Button>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </ScrollArea>
    </div>
  )
}
