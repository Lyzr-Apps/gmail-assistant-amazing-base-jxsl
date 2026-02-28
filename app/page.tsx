'use client'

import React, { useState, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { cn } from '@/lib/utils'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { FiMenu, FiActivity, FiCpu, FiMail } from 'react-icons/fi'
import { Button } from '@/components/ui/button'

import Sidebar from './sections/Sidebar'
import Dashboard from './sections/Dashboard'
import EmailDetail from './sections/EmailDetail'
import SentArchive from './sections/SentArchive'

// Types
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

interface SentEmail {
  id: string
  threadId: string
  to: string
  subject: string
  category: string
  body: string
  sentAt: string
}

type ViewMode = 'dashboard' | 'detail' | 'sent'

// Agent IDs
const MANAGER_AGENT_ID = '69a3069f9584b911c261343a'
const REPLY_SENDER_AGENT_ID = '69a306a0e6ad17493af399cd'

// JSON parsing helper
function parseAgentResponse(result: any) {
  try {
    let data = result?.response?.result
    if (typeof data === 'string') {
      try {
        data = JSON.parse(data)
      } catch {
        const jsonMatch = data.match(/```(?:json)?\s*([\s\S]*?)```/)
        if (jsonMatch) {
          data = JSON.parse(jsonMatch[1].trim())
        }
      }
    }
    if (data?.result) {
      data = typeof data.result === 'string' ? JSON.parse(data.result) : data.result
    }
    return data
  } catch (e) {
    console.error('Failed to parse agent response:', e)
    return null
  }
}

// Sample data
const SAMPLE_EMAILS: Email[] = [
  {
    id: 'sample-1', threadId: 'thread-1',
    from: 'sarah@acmecorp.com', to: 'dev@mycompany.com',
    subject: 'URGENT: Production database migration failing',
    body: 'Hi team,\n\nThe production database migration script is throwing errors on step 3. We need this resolved before the 5PM deadline today.\n\n**Error log:**\n- Connection timeout at line 142\n- Rollback triggered\n\nPlease prioritize this immediately.\n\nBest,\nSarah Chen\nCTO, AcmeCorp',
    snippet: 'Production database migration script is throwing errors...', date: '2025-02-28T10:30:00Z',
    category: 'Technical', urgency: 'Critical',
    draftReply: 'Hi Sarah,\n\nThank you for flagging this. I\'m looking into the migration script issue right now.\n\nBased on the error log, the connection timeout at line 142 suggests a network configuration issue. I\'ll:\n\n1. Check the database connection pool settings\n2. Review the migration script for any recent changes\n3. Test in staging first before re-running\n\nI\'ll have an update for you within the hour.\n\nBest regards',
  },
  {
    id: 'sample-2', threadId: 'thread-2',
    from: 'mike@designstudio.io', to: 'dev@mycompany.com',
    subject: 'Sprint planning meeting - Q2 roadmap review',
    body: 'Hey,\n\nCan we schedule a sprint planning session for next week? I\'d like to review the Q2 roadmap and discuss the new feature requests from the product team.\n\nTopics:\n- Auth module redesign\n- API rate limiting implementation\n- Mobile app beta timeline\n\nThanks,\nMike',
    snippet: 'Can we schedule a sprint planning session...', date: '2025-02-28T08:15:00Z',
    category: 'Project', urgency: 'Medium',
    draftReply: 'Hey Mike,\n\nAbsolutely, let\'s set up the sprint planning session. I\'m available next Tuesday or Wednesday afternoon.\n\nI\'ve reviewed the topics you listed and have some initial thoughts:\n- Auth module: I\'d recommend using OAuth 2.0 with PKCE flow\n- Rate limiting: We can leverage Redis for this\n- Mobile beta: Should be ready by mid-March\n\nLet me know which time works best for you.\n\nCheers',
  },
  {
    id: 'sample-3', threadId: 'thread-3',
    from: 'hr@mycompany.com', to: 'dev@mycompany.com',
    subject: 'Action Required: Annual compliance training due',
    body: 'Dear Employee,\n\nThis is a reminder that your annual compliance training is due by March 15, 2025. Please complete the following modules:\n\n1. Data Privacy & Security\n2. Code of Conduct\n3. Workplace Safety\n\nAccess the training portal at: training.mycompany.com\n\nRegards,\nHR Department',
    snippet: 'Annual compliance training is due by March 15...', date: '2025-02-27T14:00:00Z',
    category: 'Administrative', urgency: 'Low',
    draftReply: 'Hi HR Team,\n\nThank you for the reminder. I\'ll complete the compliance training modules by the March 15 deadline.\n\nBest regards',
  },
  {
    id: 'sample-4', threadId: 'thread-4',
    from: 'alex@partnertech.com', to: 'dev@mycompany.com',
    subject: 'API Integration - Authentication Issue',
    body: 'Hi,\n\nWe\'re having trouble with the API authentication on our end. The OAuth tokens are expiring much faster than expected (15 min vs documented 1 hour).\n\nCan you check if there was a recent change to the token TTL configuration?\n\nThis is blocking our integration launch scheduled for tomorrow.\n\nThanks,\nAlex Rivera\nPartnerTech',
    snippet: 'OAuth tokens are expiring much faster than expected...', date: '2025-02-28T09:45:00Z',
    category: 'External Outreach', urgency: 'High',
    draftReply: 'Hi Alex,\n\nThanks for reporting this. I\'ll investigate the token TTL configuration right away.\n\nA few questions to help diagnose:\n- Which API endpoint are you using?\n- Are you using refresh tokens?\n- When did this start happening?\n\nIn the meantime, you can use the refresh token endpoint to get new access tokens.\n\nI\'ll update you within 2 hours.\n\nBest,',
  },
  {
    id: 'sample-5', threadId: 'thread-5',
    from: 'support@client.org', to: 'dev@mycompany.com',
    subject: 'Customer Report: Dashboard loading slow',
    body: 'Support Ticket #4892\n\nMultiple customers are reporting slow dashboard loading times (>10s). This started after yesterday\'s deployment.\n\nAffected regions: US-East, EU-West\nImpacted users: ~2,400\n\nPlease investigate ASAP.\n\nSupport Team',
    snippet: 'Multiple customers reporting slow dashboard loading...', date: '2025-02-28T11:00:00Z',
    category: 'Support/Customer', urgency: 'Critical',
    draftReply: 'Hi Support Team,\n\nThank you for escalating this. I\'m treating this as a P1 incident.\n\nImmediate actions:\n1. Checking yesterday\'s deployment changes\n2. Reviewing APM metrics for US-East and EU-West\n3. Analyzing database query performance\n\nI\'ll set up a war room call in 30 minutes. Please share the ticket details and any error logs from affected users.\n\nWe\'ll have an initial RCA within 2 hours.\n\nBest regards',
  },
]

const SAMPLE_SUMMARY: EmailSummary = {
  total: 5, critical: 2, high: 1, medium: 1, low: 1,
  byCategory: { project: 1, technical: 1, administrative: 1, externalOutreach: 1, supportCustomer: 1 },
}

// ErrorBoundary
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

export default function Page() {
  // State
  const [viewMode, setViewMode] = useState<ViewMode>('dashboard')
  const [emails, setEmails] = useState<Email[]>([])
  const [summary, setSummary] = useState<EmailSummary | null>(null)
  const [selectedEmail, setSelectedEmail] = useState<Email | null>(null)
  const [sentEmails, setSentEmails] = useState<SentEmail[]>([])
  const [processing, setProcessing] = useState(false)
  const [processingStep, setProcessingStep] = useState(0)
  const [sendingReply, setSendingReply] = useState(false)
  const [sendError, setSendError] = useState<string | null>(null)
  const [processError, setProcessError] = useState<string | null>(null)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [sampleMode, setSampleMode] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const displayEmails = sampleMode && emails.length === 0 ? SAMPLE_EMAILS : emails
  const displaySummary = sampleMode && !summary ? SAMPLE_SUMMARY : summary

  // Process Inbox
  const handleProcessInbox = useCallback(async (query: string, maxResults: number) => {
    setProcessing(true)
    setProcessError(null)
    setProcessingStep(0)
    setActiveAgentId(MANAGER_AGENT_ID)

    // Animate steps
    const stepInterval = setInterval(() => {
      setProcessingStep((prev) => (prev < 3 ? prev + 1 : prev))
    }, 4000)

    try {
      const message = `Process my inbox. Fetch recent emails, categorize them, detect urgency, and draft replies. Max results: ${maxResults}.${query ? ` Filter: ${query}` : ''}`
      const result = await callAIAgent(message, MANAGER_AGENT_ID)
      clearInterval(stepInterval)
      setProcessingStep(3)

      if (result?.success) {
        const data = parseAgentResponse(result)
        if (data) {
          const parsedEmails = Array.isArray(data?.emails) ? data.emails.map((e: any) => ({
            id: e?.id ?? Math.random().toString(36).substring(7),
            threadId: e?.threadId ?? e?.thread_id ?? '',
            from: e?.from ?? 'Unknown',
            to: e?.to ?? '',
            subject: e?.subject ?? 'No Subject',
            body: e?.body ?? '',
            snippet: e?.snippet ?? '',
            date: e?.date ?? '',
            category: e?.category ?? 'Uncategorized',
            urgency: e?.urgency ?? 'Low',
            draftReply: e?.draftReply ?? e?.draft_reply ?? '',
            status: 'pending' as const,
          })) : []
          setEmails(parsedEmails)

          const parsedSummary = data?.summary
          if (parsedSummary) {
            setSummary({
              total: parsedSummary?.total ?? parsedEmails.length,
              critical: parsedSummary?.critical ?? 0,
              high: parsedSummary?.high ?? 0,
              medium: parsedSummary?.medium ?? 0,
              low: parsedSummary?.low ?? 0,
              byCategory: {
                project: parsedSummary?.byCategory?.project ?? parsedSummary?.by_category?.project ?? 0,
                technical: parsedSummary?.byCategory?.technical ?? parsedSummary?.by_category?.technical ?? 0,
                administrative: parsedSummary?.byCategory?.administrative ?? parsedSummary?.by_category?.administrative ?? 0,
                externalOutreach: parsedSummary?.byCategory?.externalOutreach ?? parsedSummary?.by_category?.external_outreach ?? 0,
                supportCustomer: parsedSummary?.byCategory?.supportCustomer ?? parsedSummary?.by_category?.support_customer ?? 0,
              },
            })
          } else {
            // Build summary from emails
            const cats = { project: 0, technical: 0, administrative: 0, externalOutreach: 0, supportCustomer: 0 }
            let critical = 0, high = 0, medium = 0, low = 0
            parsedEmails.forEach((e: Email) => {
              const u = e.urgency?.toLowerCase()
              if (u === 'critical') critical++
              else if (u === 'high') high++
              else if (u === 'medium') medium++
              else low++
              const c = e.category?.toLowerCase()
              if (c === 'project') cats.project++
              else if (c === 'technical') cats.technical++
              else if (c === 'administrative') cats.administrative++
              else if (c === 'external outreach') cats.externalOutreach++
              else if (c?.includes('support') || c?.includes('customer')) cats.supportCustomer++
            })
            setSummary({ total: parsedEmails.length, critical, high, medium, low, byCategory: cats })
          }
        } else {
          setProcessError('Could not parse the agent response. The response format may be unexpected.')
        }
      } else {
        setProcessError(result?.error ?? 'Failed to process inbox. Please try again.')
      }
    } catch (err) {
      clearInterval(stepInterval)
      setProcessError(err instanceof Error ? err.message : 'An unexpected error occurred.')
    } finally {
      setProcessing(false)
      setActiveAgentId(null)
    }
  }, [])

  // Send Reply
  const handleSendReply = useCallback(async (threadId: string, replyBody: string): Promise<boolean> => {
    setSendingReply(true)
    setSendError(null)
    setActiveAgentId(REPLY_SENDER_AGENT_ID)

    try {
      const message = `Reply to thread ${threadId} with the following message: ${replyBody}`
      const result = await callAIAgent(message, REPLY_SENDER_AGENT_ID)

      if (result?.success) {
        setSendingReply(false)
        setActiveAgentId(null)
        return true
      } else {
        setSendError(result?.error ?? 'Failed to send reply. Please try again.')
        setSendingReply(false)
        setActiveAgentId(null)
        return false
      }
    } catch (err) {
      setSendError(err instanceof Error ? err.message : 'An unexpected error occurred.')
      setSendingReply(false)
      setActiveAgentId(null)
      return false
    }
  }, [])

  // Mark as replied
  const handleMarkReplied = useCallback((emailId: string, sentData: SentEmail) => {
    setEmails((prev) => prev.map((e) => e.id === emailId ? { ...e, status: 'replied' as const } : e))
    setSentEmails((prev) => [sentData, ...prev])
  }, [])

  // Select email
  const handleSelectEmail = useCallback((email: Email) => {
    setSelectedEmail(email)
    setViewMode('detail')
    setSendError(null)
  }, [])

  // Back from detail
  const handleBackFromDetail = useCallback(() => {
    setViewMode('dashboard')
    setSelectedEmail(null)
    setSendError(null)
  }, [])

  const displaySentEmails = sampleMode && sentEmails.length === 0
    ? [{ id: 'sent-sample-1', threadId: 'thread-1', to: 'sarah@acmecorp.com', subject: 'RE: URGENT: Production database migration failing', category: 'Technical', body: 'Hi Sarah, I have investigated and fixed the migration issue...', sentAt: '2025-02-28T11:15:00Z' }]
    : sentEmails

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground flex">
        {/* Sidebar */}
        <Sidebar
          viewMode={viewMode}
          setViewMode={setViewMode}
          emails={displayEmails}
          summary={displaySummary}
          activeAgentId={activeAgentId}
          sidebarOpen={sidebarOpen}
          setSidebarOpen={setSidebarOpen}
        />

        {/* Main Content */}
        <main className="flex-1 flex flex-col min-h-screen overflow-hidden">
          {/* Top Bar */}
          <header className="flex items-center justify-between px-4 py-3 border-b border-border bg-card/50">
            <div className="flex items-center gap-3">
              <Button variant="ghost" size="sm" className="md:hidden" onClick={() => setSidebarOpen(true)}>
                <FiMenu className="w-5 h-5" />
              </Button>
              <h2 className="text-sm font-semibold capitalize">
                {viewMode === 'detail' ? 'Email Detail' : viewMode === 'sent' ? 'Sent & Archive' : 'Dashboard'}
              </h2>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <Switch
                  id="sample-toggle"
                  checked={sampleMode}
                  onCheckedChange={setSampleMode}
                />
                <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer">
                  Sample Data
                </Label>
              </div>
            </div>
          </header>

          {/* Content Area */}
          <div className="flex-1 overflow-hidden">
            {viewMode === 'dashboard' && (
              <Dashboard
                emails={displayEmails}
                summary={displaySummary}
                processing={processing}
                processingStep={processingStep}
                onProcessInbox={handleProcessInbox}
                onSelectEmail={handleSelectEmail}
                error={processError}
              />
            )}
            {viewMode === 'detail' && selectedEmail && (
              <EmailDetail
                email={selectedEmail}
                onBack={handleBackFromDetail}
                onSendReply={handleSendReply}
                onMarkReplied={handleMarkReplied}
                sendingReply={sendingReply}
                sendError={sendError}
              />
            )}
            {viewMode === 'sent' && (
              <SentArchive sentEmails={displaySentEmails} />
            )}
          </div>

          {/* Agent Status Footer */}
          <footer className="border-t border-border bg-card/30 px-4 py-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <div className={cn('w-2 h-2 rounded-full', activeAgentId === MANAGER_AGENT_ID ? 'bg-primary animate-pulse' : 'bg-muted')}>
                  </div>
                  <span className="text-[10px] text-muted-foreground font-mono">
                    <FiCpu className="w-3 h-3 inline mr-1" />
                    Email Workflow Manager
                  </span>
                  {activeAgentId === MANAGER_AGENT_ID && (
                    <Badge variant="outline" className="text-[8px] px-1 py-0 text-primary border-primary/40">
                      ACTIVE
                    </Badge>
                  )}
                </div>
                <Separator orientation="vertical" className="h-4" />
                <div className="flex items-center gap-2">
                  <div className={cn('w-2 h-2 rounded-full', activeAgentId === REPLY_SENDER_AGENT_ID ? 'bg-primary animate-pulse' : 'bg-muted')}>
                  </div>
                  <span className="text-[10px] text-muted-foreground font-mono">
                    <FiMail className="w-3 h-3 inline mr-1" />
                    Reply Sender
                  </span>
                  {activeAgentId === REPLY_SENDER_AGENT_ID && (
                    <Badge variant="outline" className="text-[8px] px-1 py-0 text-primary border-primary/40">
                      ACTIVE
                    </Badge>
                  )}
                </div>
              </div>
              <span className="text-[10px] text-muted-foreground">
                <FiActivity className="w-3 h-3 inline mr-1" />
                2 agents ready
              </span>
            </div>
          </footer>
        </main>
      </div>
    </ErrorBoundary>
  )
}
