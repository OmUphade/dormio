// ui-spec: design-system/dormio/pages/ai-assistant.md
'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import {
  ChatCircle,
  MagnifyingGlass,
  ShieldCheck,
  CheckCircle,
  Warning,
  PaperPlaneRight,
  ThumbsUp,
  ThumbsDown,
  BookOpen,
  ArrowRight,
  Buildings,
  XCircle,
} from '@phosphor-icons/react';

const SEARCH_STARTERS = [
  'Girls PG in Hinjawadi Pune under 10k with CCTV',
  'Boys hostel near Kothrud with verified reviews',
  'Pure veg daily mess near Koramangala Bengaluru',
  'Compare top verified coed PGs under 12000',
];

const RESIDENT_STARTERS = [
  'What is the hostel curfew timing and late entry policy?',
  'Check my pending rent dues for this month',
  'What is on today mess menu?',
  'Raise a complaint for leaking bathroom tap in Room 304',
];

export default function AiAssistantWorkspace({ defaultMode = 'SEARCH_CONCIERGE' }) {
  const [mode, setMode] = useState(defaultMode);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [propertyId, setPropertyId] = useState('11111111-1111-4111-8111-111111111111');
  const [messages, setMessages] = useState([]);
  const [feedbackMap, setFeedbackMap] = useState({});
  const scrollRef = useRef(null);

  useEffect(() => {
    const updateOnlineStatus = () => setIsOffline(!navigator.onLine);
    updateOnlineStatus();
    window.addEventListener('online', updateOnlineStatus);
    window.addEventListener('offline', updateOnlineStatus);
    return () => {
      window.removeEventListener('online', updateOnlineStatus);
      window.removeEventListener('offline', updateOnlineStatus);
    };
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isSending]);

  const activeStarters = mode === 'SEARCH_CONCIERGE' ? SEARCH_STARTERS : RESIDENT_STARTERS;

  const handleSubmit = async (customText = null) => {
    const text = (customText ?? input).trim();
    if (!text || isSending) return;

    setErrorMsg(null);
    if (!customText) setInput('');

    const userMsgId = `usr-${Date.now()}`;
    setMessages((prev) => [...prev, { id: userMsgId, role: 'USER', content: text, mode }]);
    setIsSending(true);

    try {
      if (mode === 'SEARCH_CONCIERGE') {
        const res = await fetch('/api/v1/ai/concierge', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: text }),
        });

        const data = await res.json();
        if (!res.ok && !data.blocked) {
          throw new Error(data.error?.message || 'Unable to query Search Concierge.');
        }

        setMessages((prev) => [
          ...prev,
          {
            id: `ast-${Date.now()}`,
            role: 'ASSISTANT',
            content: data.explanation || 'Here are verified public listings matching your request.',
            listings: data.listings || [],
            comparison: data.comparison || [],
            filters: data.filters || null,
            provider: data.provider || 'OLLAMA',
            aiLabel: data.aiLabel || 'Dormio AI Concierge',
            disclaimer: data.disclaimer,
            blocked: !!data.blocked,
          },
        ]);
      } else {
        const res = await fetch('/api/v1/ai/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            propertyId,
            mode: 'RESIDENT_ASSISTANT',
            message: text,
            stream: false,
          }),
        });

        if (res.status === 401) {
          setMessages((prev) => [
            ...prev,
            {
              id: `ast-${Date.now()}`,
              role: 'ASSISTANT',
              content:
                'Sign in as a verified resident to view personal dues, complaints, or submit action proposals. Public property search works in Search Concierge mode without login.',
              requiresSignIn: true,
              sources: [],
              aiLabel: 'Dormio Resident Assistant',
            },
          ]);
          return;
        }

        const data = await res.json();
        if (!res.ok && !data.blocked) {
          throw new Error(data.error?.message || 'Unable to reach Resident Assistant.');
        }

        setMessages((prev) => [
          ...prev,
          {
            id: data.messageId || `ast-${Date.now()}`,
            role: 'ASSISTANT',
            content: data.answer,
            sources: data.sources || [],
            pendingAction: data.pendingAction || null,
            provider: data.provider || 'OLLAMA',
            aiLabel: data.aiLabel || 'Dormio AI Assistant',
            disclaimer: data.disclaimer,
            blocked: !!data.blocked,
          },
        ]);
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to connect to AI Gateway. Please retry or browse Search.');
    } finally {
      setIsSending(false);
    }
  };

  const handleActionDecision = async (msgId, actionId, decision) => {
    try {
      const res = await fetch('/api/v1/ai/actions/decide', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ actionId, decision }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error?.message || 'Could not update proposal');
      }

      setMessages((prev) =>
        prev.map((m) =>
          m.id === msgId
            ? {
                ...m,
                pendingAction: {
                  ...m.pendingAction,
                  status:
                    data.action?.status || (decision === 'CONFIRM' ? 'EXECUTED' : 'CANCELLED'),
                },
              }
            : m
        )
      );
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const handleFeedback = async (messageId, rating) => {
    setFeedbackMap((prev) => ({ ...prev, [messageId]: rating }));
    try {
      await fetch('/api/v1/ai/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messageId,
          rating,
          reason: rating === 'DOWN' ? 'User flagged incorrect or unhelpful answer' : '',
        }),
      });
    } catch {
      // Non-blocking feedback logging
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Offline Banner */}
      {isOffline && (
        <div
          role="alert"
          className="mb-4 p-4 rounded-lg bg-warning/10 border border-warning text-foreground text-sm flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2">
            <Warning size={20} className="text-warning shrink-0" />
            <span>You appear to be offline. Live AI assistance requires connectivity.</span>
          </div>
          <Link href="/search" className="text-ai font-semibold hover:underline shrink-0">
            Browse Cached Search
          </Link>
        </div>
      )}

      {/* AI Transparency & Disclosure Banner */}
      <div className="mb-6 p-4 rounded-lg bg-card border border-border shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3">
          <div className="w-10 h-10 rounded-md bg-ai text-accent-foreground flex items-center justify-center shrink-0">
            <ChatCircle size={22} weight="fill" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-heading font-bold text-foreground">
                Dormio AI Concierge &amp; Resident Assistant
              </h1>
              <span className="px-2.5 py-0.5 rounded-pill text-xs font-semibold bg-muted border border-border text-ai">
                AI Disclosure · Verified Tools
              </span>
            </div>
            <p className="text-sm text-muted-foreground mt-0.5">
              Answers cite public listings or property rules. Write actions always pause for your
              confirmation.
            </p>
          </div>
        </div>

        {messages.length > 0 && (
          <button
            type="button"
            onClick={() => setMessages([])}
            className="min-h-11 px-4 py-2 rounded-md border border-border bg-muted hover:bg-card text-sm font-medium text-foreground transition-colors self-start sm:self-auto"
          >
            New Session
          </button>
        )}
      </div>

      {/* Main 12-Column Asymmetric Editorial Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Context & Mode Rail (4 cols; second on mobile so chat stage stays primary) */}
        <aside className="order-2 lg:order-1 lg:col-span-4 space-y-5">
          {/* Mode Selector Card */}
          <div className="bg-card rounded-lg border border-border shadow-sm p-5 space-y-4">
            <h2 className="text-sm font-heading font-bold uppercase tracking-wider text-muted-foreground">
              Assistant Mode
            </h2>

            <div className="grid grid-cols-1 gap-2.5" role="tablist" aria-label="AI Assistant Mode">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'SEARCH_CONCIERGE'}
                onClick={() => setMode('SEARCH_CONCIERGE')}
                className={`min-h-11 w-full text-left p-3.5 rounded-md border transition-colors flex items-start gap-3 ${
                  mode === 'SEARCH_CONCIERGE'
                    ? 'bg-muted border-ai text-foreground'
                    : 'bg-card border-border text-muted-foreground hover:bg-muted'
                }`}
              >
                <MagnifyingGlass
                  size={20}
                  className={
                    mode === 'SEARCH_CONCIERGE' ? 'text-ai shrink-0 mt-0.5' : 'shrink-0 mt-0.5'
                  }
                />
                <div>
                  <div className="text-sm font-bold text-foreground">Public Search Concierge</div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    Natural-language hostel, PG &amp; mess finder with public comparison.
                  </div>
                </div>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={mode === 'RESIDENT_ASSISTANT'}
                onClick={() => setMode('RESIDENT_ASSISTANT')}
                className={`min-h-11 w-full text-left p-3.5 rounded-md border transition-colors flex items-start gap-3 ${
                  mode === 'RESIDENT_ASSISTANT'
                    ? 'bg-muted border-ai text-foreground'
                    : 'bg-card border-border text-muted-foreground hover:bg-muted'
                }`}
              >
                <Buildings
                  size={20}
                  className={
                    mode === 'RESIDENT_ASSISTANT' ? 'text-ai shrink-0 mt-0.5' : 'shrink-0 mt-0.5'
                  }
                />
                <div>
                  <div className="text-sm font-bold text-foreground">Resident Stay Assistant</div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    Check curfew rules, dues, menus, and propose complaints or outpasses.
                  </div>
                </div>
              </button>
            </div>

            {mode === 'RESIDENT_ASSISTANT' && (
              <div className="pt-2 border-t border-border">
                <label
                  htmlFor="ai-property-select"
                  className="block text-xs font-semibold text-foreground mb-1.5"
                >
                  Active Property Scope
                </label>
                <select
                  id="ai-property-select"
                  value={propertyId}
                  onChange={(e) => setPropertyId(e.target.value)}
                  className="w-full min-h-11 px-3 py-2 rounded-md border border-border bg-muted text-sm text-foreground"
                >
                  <option value="11111111-1111-4111-8111-111111111111">
                    Stanza Living Hinjawadi Grand
                  </option>
                  <option value="22222222-2222-4222-8222-222222222222">
                    Kothrud Scholars Residence
                  </option>
                </select>
              </div>
            )}
          </div>

          {/* Starter Prompts Card */}
          <div className="bg-card rounded-lg border border-border shadow-sm p-5 space-y-3">
            <h2 className="text-sm font-heading font-bold uppercase tracking-wider text-muted-foreground">
              Try Asking
            </h2>
            <div className="space-y-2">
              {activeStarters.map((starter) => (
                <button
                  key={starter}
                  type="button"
                  onClick={() => handleSubmit(starter)}
                  className="w-full min-h-11 text-left px-3.5 py-2.5 rounded-md bg-muted hover:bg-card border border-border text-sm text-foreground transition-colors flex items-center justify-between gap-2"
                >
                  <span>{starter}</span>
                  <ArrowRight size={16} className="text-ai shrink-0" />
                </button>
              ))}
            </div>
          </div>

          {/* Privacy & Safety Commitments Card */}
          <div className="bg-card rounded-lg border border-border shadow-sm p-5 space-y-2.5">
            <div className="flex items-center gap-2 text-sm font-bold text-foreground">
              <ShieldCheck size={20} className="text-mess shrink-0" weight="fill" />
              <span>Privacy &amp; Confirmation Guarantee</span>
            </div>
            <ul className="text-sm text-muted-foreground space-y-1.5 list-disc pl-5">
              <li>
                Personal dues &amp; resident data run local-first and never touch external cloud
                APIs.
              </li>
              <li>Every write tool creates a preview proposal that requires your Confirm tap.</li>
              <li>Public search exposes only verified listing DTO fields without PII.</li>
            </ul>
          </div>
        </aside>

        {/* Right Conversation Stage (8 cols; primary on mobile) */}
        <section
          aria-label="Conversation Area"
          className="order-1 lg:order-2 lg:col-span-8 bg-card rounded-lg border border-border shadow-sm flex flex-col"
        >
          {/* Message List */}
          <div
            ref={scrollRef}
            className="p-5 sm:p-6 space-y-5 min-h-96 max-h-screen overflow-y-auto"
          >
            {messages.length === 0 ? (
              <div className="py-10 text-center space-y-4">
                <div className="w-14 h-14 mx-auto rounded-arch bg-muted border border-border flex items-center justify-center text-ai">
                  <ChatCircle size={28} />
                </div>
                <div className="max-w-md mx-auto space-y-1.5">
                  <h2 className="text-lg font-heading font-bold text-foreground">
                    {mode === 'SEARCH_CONCIERGE'
                      ? 'Ask Dormio to find and compare stays'
                      : 'Ask anything about your stay'}
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    {mode === 'SEARCH_CONCIERGE'
                      ? 'Describe your budget, locality, gender preference, or food type in plain English.'
                      : 'Check your rent balance, house rules, today dining menu, or propose a maintenance ticket.'}
                  </p>
                </div>
              </div>
            ) : (
              messages.map((msg) =>
                msg.role === 'USER' ? (
                  <div key={msg.id} className="flex justify-end">
                    <div className="max-w-xl px-4 py-3 rounded-lg bg-ai text-accent-foreground text-sm font-medium shadow-sm">
                      {msg.content}
                    </div>
                  </div>
                ) : (
                  <article
                    key={msg.id}
                    className={`p-4 sm:p-5 rounded-lg border space-y-3 ${
                      msg.blocked
                        ? 'bg-destructive/5 border-destructive text-foreground'
                        : 'bg-muted border-border text-foreground'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                      <span className="font-semibold text-ai flex items-center gap-1.5">
                        <ChatCircle size={15} weight="fill" />
                        <span>{msg.aiLabel || 'Dormio AI'}</span>
                      </span>
                      {msg.provider && (
                        <span className="px-2 py-0.5 rounded-pill bg-card border border-border font-medium">
                          Model: {msg.provider}
                        </span>
                      )}
                    </div>

                    <p className="text-sm leading-relaxed text-foreground whitespace-pre-line">
                      {msg.content}
                    </p>

                    {msg.requiresSignIn && (
                      <div className="pt-1">
                        <Link
                          href="/login"
                          className="inline-flex min-h-11 items-center gap-2 px-4 py-2 rounded-md bg-primary text-primary-foreground text-sm font-semibold hover:bg-secondary transition-colors"
                        >
                          <span>Sign In to Access Resident Tools</span>
                          <ArrowRight size={16} />
                        </Link>
                      </div>
                    )}

                    {/* Source Citation Chips (RAG) */}
                    {Array.isArray(msg.sources) && msg.sources.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1">
                          <BookOpen size={14} />
                          <span>Sources:</span>
                        </span>
                        {msg.sources.map((src) => (
                          <span
                            key={src.id}
                            className="px-2.5 py-1 rounded-pill bg-card border border-border text-xs font-medium text-foreground"
                          >
                            {src.sourceType}: {src.title}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Public Listing Cards (Search Concierge) */}
                    {Array.isArray(msg.listings) && msg.listings.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                        {msg.listings.map((item) => (
                          <Link
                            key={item.id}
                            href={`/listings/${item.slug}`}
                            className="p-3.5 rounded-md bg-card border border-border hover:border-ai transition-colors block space-y-1.5"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span className="text-sm font-heading font-bold text-foreground">
                                {item.title}
                              </span>
                              <span className="px-2 py-0.5 rounded-pill bg-muted text-xs font-semibold text-primary shrink-0">
                                {item.propertyKind}
                              </span>
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {item.locality}, {item.city} · {item.genderPolicy}
                            </div>
                            <div className="flex items-center justify-between pt-1 text-sm">
                              <strong className="text-foreground">
                                ₹
                                {Math.round((item.minRentPaise || 0) / 100).toLocaleString('en-IN')}
                                /mo
                              </strong>
                              <span className="text-xs font-semibold text-mess">
                                {item.verifiedListing ? 'Verified' : 'Public Listing'}
                                {item.cctvMonitored ? ' · CCTV' : ''}
                              </span>
                            </div>
                          </Link>
                        ))}
                      </div>
                    )}

                    {/* Explicit Confirmation Proposal Card (Human-in-the-loop) */}
                    {msg.pendingAction && (
                      <div className="p-4 rounded-md bg-card border-2 border-warning space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-foreground flex items-center gap-1.5">
                            <Warning size={18} className="text-warning" weight="fill" />
                            <span>Action Confirmation Required</span>
                          </span>
                          <span className="px-2.5 py-0.5 rounded-pill text-xs font-bold bg-muted text-foreground border border-border">
                            {msg.pendingAction.status}
                          </span>
                        </div>
                        <p className="text-sm text-foreground">
                          {msg.pendingAction.proposalSummary}
                        </p>
                        {msg.pendingAction.status === 'PROPOSED' ? (
                          <div className="flex flex-wrap items-center gap-3">
                            <button
                              type="button"
                              onClick={() =>
                                handleActionDecision(msg.id, msg.pendingAction.id, 'CONFIRM')
                              }
                              className="min-h-11 px-4 py-2 rounded-md bg-mess text-success-foreground text-sm font-semibold hover:opacity-90 transition-opacity flex items-center gap-1.5"
                            >
                              <CheckCircle size={18} weight="fill" />
                              <span>Confirm &amp; Execute</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleActionDecision(msg.id, msg.pendingAction.id, 'CANCEL')
                              }
                              className="min-h-11 px-4 py-2 rounded-md bg-muted border border-border text-sm font-semibold text-destructive hover:bg-card transition-colors flex items-center gap-1.5"
                            >
                              <XCircle size={18} />
                              <span>Cancel Proposal</span>
                            </button>
                          </div>
                        ) : (
                          <div className="text-sm font-semibold text-mess flex items-center gap-1.5">
                            <CheckCircle size={18} />
                            <span>Action status: {msg.pendingAction.status}</span>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Feedback & Incorrect Answer Disclosure Row */}
                    {!msg.blocked && (
                      <div className="pt-2 border-t border-border flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                        <span>{msg.disclaimer || 'Verify details against property rules.'}</span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleFeedback(msg.id, 'UP')}
                            aria-label="Mark response helpful"
                            className={`min-h-11 min-w-11 px-2.5 rounded-md border transition-colors flex items-center gap-1 ${
                              feedbackMap[msg.id] === 'UP'
                                ? 'bg-mess text-success-foreground border-mess'
                                : 'bg-card border-border text-muted-foreground hover:text-foreground'
                            }`}
                          >
                            <ThumbsUp size={15} />
                            <span>Helpful</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleFeedback(msg.id, 'DOWN')}
                            aria-label="Report incorrect answer"
                            className={`min-h-11 min-w-11 px-2.5 rounded-md border transition-colors flex items-center gap-1 ${
                              feedbackMap[msg.id] === 'DOWN'
                                ? 'bg-destructive text-destructive-foreground border-destructive'
                                : 'bg-card border-border text-muted-foreground hover:text-destructive'
                            }`}
                          >
                            <ThumbsDown size={15} />
                            <span>Report Incorrect</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </article>
                )
              )
            )}

            {isSending && (
              <div className="p-4 rounded-lg bg-muted border border-border text-sm text-muted-foreground flex items-center gap-2">
                <ChatCircle size={18} className="text-ai animate-pulse" />
                <span>Consulting Dormio knowledge base &amp; verified tools...</span>
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="p-3.5 rounded-lg bg-destructive/10 border border-destructive text-sm text-destructive flex items-center justify-between gap-2"
              >
                <span>{errorMsg}</span>
                <button
                  type="button"
                  onClick={() => setErrorMsg(null)}
                  className="text-xs font-bold underline"
                >
                  Dismiss
                </button>
              </div>
            )}
          </div>

          {/* Sticky Composer Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSubmit();
            }}
            className="p-4 border-t border-border bg-card rounded-b-lg flex items-center gap-3"
          >
            <label htmlFor="ai-chat-input" className="sr-only">
              Ask Dormio AI
            </label>
            <input
              id="ai-chat-input"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                mode === 'SEARCH_CONCIERGE'
                  ? 'e.g. Girls PG in Hinjawadi under 10k with CCTV...'
                  : 'Ask curfew rules, rent dues, today menu, or propose a ticket...'
              }
              disabled={isSending || isOffline}
              className="flex-1 min-h-11 px-4 py-2.5 rounded-md border border-border bg-muted text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ai"
            />
            <button
              type="submit"
              disabled={isSending || isOffline || !input.trim()}
              className="min-h-11 px-5 py-2.5 rounded-md bg-ai hover:opacity-90 disabled:bg-muted disabled:text-muted-foreground disabled:border disabled:border-border disabled:opacity-100 text-accent-foreground text-sm font-semibold transition-colors flex items-center gap-2 shrink-0"
            >
              <span>Send</span>
              <PaperPlaneRight size={18} weight="fill" />
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
