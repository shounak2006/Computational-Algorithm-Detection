import { useState, type FormEvent, type ReactNode } from "react"
import {
  ArrowUp,
  Bot,
  ChevronDown,
  CornerDownLeft,
  LoaderCircle,
  Sparkles,
  Trash2,
} from "lucide-react"

export interface AssistantMessage {
  id: string
  role: "user" | "assistant"
  content: string
}

interface AssistantPanelProps {
  provider: string
  providers: string[]
  onProviderChange: (provider: string) => void
  messages: AssistantMessage[]
  onSend: (message: string) => void
  onClear?: () => void
  busy: boolean
  disabled?: boolean
  onConnectApi?: () => void
}

function renderInlineMarkdown(line: string): ReactNode[] {
  const tokenPattern = /(\*\*[^*]+\*\*|`[^`]+`)/g
  const parts = line.split(tokenPattern)

  return parts.map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={index}>{part.slice(2, -2)}</strong>
    }

    if (part.startsWith("`") && part.endsWith("`")) {
      return <code key={index}>{part.slice(1, -1)}</code>
    }

    return <span key={index}>{part}</span>
  })
}

function AssistantMarkdown({ content }: { content: string }) {
  const lines = content.split(/\r?\n/)

  return (
    <div className="assistant-markdown">
      {lines.map((line, index) => {
        const trimmed = line.trim()

        if (!trimmed) {
          return <div className="assistant-markdown-spacer" key={index} />
        }

        if (/^[-*]\s+/.test(trimmed)) {
          return (
            <div className="assistant-markdown-list-item" key={index}>
              <span aria-hidden="true">•</span>
              <span>{renderInlineMarkdown(trimmed.replace(/^[-*]\s+/, ""))}</span>
            </div>
          )
        }

        if (/^\d+\.\s+/.test(trimmed)) {
          return (
            <div className="assistant-markdown-list-item" key={index}>
              <span>{trimmed.match(/^\d+/)?.[0]}.</span>
              <span>{renderInlineMarkdown(trimmed.replace(/^\d+\.\s+/, ""))}</span>
            </div>
          )
        }

        return <p key={index}>{renderInlineMarkdown(trimmed)}</p>
      })}
    </div>
  )
}

export function AssistantPanel({
  provider,
  providers,
  onProviderChange,
  messages,
  onSend,
  onClear,
  busy,
  disabled = false,
  onConnectApi,
}: AssistantPanelProps) {
  const [draft, setDraft] = useState("")
  const providerOptions = providers.length
    ? providers
    : ["groq", "gemini", "anthropic"]

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const message = draft.trim()

    if (!message || busy || disabled) return

    onSend(message)
    setDraft("")
  }

  return (
    <div className="assistant-panel">
      <div className="assistant-header">
        <div className="assistant-title-row">
          <div className="assistant-avatar">
            <Bot size={17} />
          </div>
          <div className="assistant-heading-copy">
            <div className="assistant-title">Research assistant</div>
            <div className="assistant-subtitle">PROMETHEUS AI</div>
          </div>
          <Sparkles size={15} className="assistant-sparkle" />
          {messages.length > 0 && onClear && (
            <button
              type="button"
              className="assistant-clear-button"
              onClick={onClear}
              disabled={busy}
              aria-label="Clear assistant conversation"
              title="Clear conversation"
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>

        <label className="assistant-provider-label" htmlFor="assistant-provider">
          ACTIVE PROVIDER
        </label>
        <div className="assistant-provider-select-wrap">
          <select
            id="assistant-provider"
            className="assistant-provider-select"
            value={provider}
            onChange={(event) => onProviderChange(event.target.value)}
            disabled={disabled || busy}
          >
            {providerOptions.map((item) => (
              <option value={item} key={item}>
                {item.toUpperCase()}
              </option>
            ))}
          </select>
          <ChevronDown size={14} />
        </div>
      </div>

      <div className="assistant-context-note">
        <span className="assistant-context-dot" />
        Active graph, discovery, and verification context
      </div>

      {disabled && onConnectApi && (
        <div className="assistant-connect-area">
          <p>Sign in to your PROMETHEUS account to enable research assistance.</p>
          <button
            type="button"
            className="assistant-connect-button"
            onClick={onConnectApi}
          >
            Open account settings
          </button>
        </div>
      )}

      <div className="assistant-messages" aria-live="polite">
        {messages.length === 0 ? (
          <div className="assistant-empty-state">
            <div className="assistant-empty-icon">
              <Sparkles size={21} />
            </div>
            <div className="assistant-empty-title">Explore your research</div>
            <p>
              Ask questions about minimum vertex cover, discovery results,
              algorithm behavior, or verification.
            </p>
            <div className="assistant-suggestion-list" aria-label="Suggested questions">
              {[
                "Explain the current graph",
                "Interpret the latest discovery",
                "What does optimality mean?",
              ].map((suggestion) => (
                <button
                  type="button"
                  className="assistant-suggestion"
                  key={suggestion}
                  onClick={() => setDraft(suggestion)}
                  disabled={disabled || busy}
                >
                  <Sparkles size={12} />
                  <span>{suggestion}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((message) => (
            <article
              className={`assistant-message assistant-message-${message.role}`}
              key={message.id}
            >
              <div className="assistant-message-role">
                {message.role === "user" ? "YOU" : "PROMETHEUS"}
              </div>
              <div className="assistant-message-content">
                <AssistantMarkdown content={message.content} />
              </div>
            </article>
          ))
        )}

        {busy && (
          <div className="assistant-thinking">
            <LoaderCircle size={15} className="assistant-spinner" />
            <span>Analyzing your request…</span>
          </div>
        )}
      </div>

      <form className="assistant-composer" onSubmit={handleSubmit}>
        <textarea
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder={disabled ? "Connect the API to start…" : "Ask your research assistant…"}
          rows={3}
          disabled={disabled || busy}
          aria-label="Message the research assistant"
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault()
              event.currentTarget.form?.requestSubmit()
            }
          }}
        />
        <div className="assistant-composer-footer">
          <span className="assistant-composer-hint">
            <CornerDownLeft size={12} /> Enter to send
          </span>
          <button
            type="submit"
            className="assistant-send-button"
            disabled={disabled || busy || !draft.trim()}
            aria-label="Send message"
          >
            {busy ? (
              <LoaderCircle size={15} className="assistant-spinner" />
            ) : (
              <ArrowUp size={17} />
            )}
          </button>
        </div>
      </form>
      <div className="assistant-disclaimer">
        AI responses may require independent mathematical verification.
      </div>
    </div>
  )
}