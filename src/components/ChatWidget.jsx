import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bot,
  Send,
  X,
  Sparkles,
  Trash2,
  ShoppingCart,
  ChevronDown,
  ChevronUp,
  Database
} from 'lucide-react';
import api, { extractErrorMessage } from '../api/axiosClient';
import { useCart } from '../context/CartContext';
import { formatCurrency, handleImageError } from '../utils/formatters';

const SESSION_KEY = 'estore_chat_session_id';

function getOrCreateSessionId() {
  let id = localStorage.getItem(SESSION_KEY);
  if (!id) {
    id = 'chat-' + Math.random().toString(36).slice(2, 12);
    localStorage.setItem(SESSION_KEY, id);
  }
  return id;
}

const STARTER_PROMPTS = [
  'Headphones under ₹20,000',
  'Shipping & GST policy',
  'Razorpay payment options',
  'Track my recent orders'
];

function renderFormattedText(text) {
  return text.split('\n').map((line, idx) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    return (
      <div key={idx} style={{ marginBottom: idx < text.split('\n').length - 1 ? '0.35rem' : 0 }}>
        {parts.map((part, pIdx) =>
          part.startsWith('**') && part.endsWith('**') ? (
            <strong key={pIdx}>{part.slice(2, -2)}</strong>
          ) : (
            <span key={pIdx}>{part}</span>
          )
        )}
      </div>
    );
  });
}

export default function ChatWidget() {
  const { addToCart } = useCart();
  const [open, setOpen] = useState(false);
  const [sessionId, setSessionId] = useState(() => getOrCreateSessionId());
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [engineUsed, setEngineUsed] = useState('lightweight-tfidf-rag');
  const [expandedSources, setExpandedSources] = useState({});
  const scrollRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    let active = true;
    api.get(`/chat/history/${encodeURIComponent(sessionId)}`)
      .then((res) => {
        if (!active) return;
        if (Array.isArray(res.data) && res.data.length > 0) {
          setMessages(
            res.data.map((m) => ({
              id: m.id,
              role: m.role,
              content: m.content,
              sourcesSummary: m.sourcesSummary,
              sources: [],
              recommendedProducts: []
            }))
          );
        }
      })
      .catch(() => {});
    return () => { active = false; };
  }, [open, sessionId]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, sending, open]);

  const sendMessage = async (textToSend) => {
    const trimmed = (textToSend ?? input).trim();
    if (!trimmed || sending) return;

    const tempUserMsg = {
      id: 'u-' + Date.now(),
      role: 'USER',
      content: trimmed
    };

    setMessages((prev) => [...prev, tempUserMsg]);
    if (!textToSend) setInput('');
    setSending(true);

    try {
      const { data } = await api.post('/chat', {
        message: trimmed,
        sessionId
      });
      setEngineUsed(data.engineUsed || 'lightweight-tfidf-rag');
      setMessages((prev) => [
        ...prev,
        {
          id: 'a-' + Date.now(),
          role: 'ASSISTANT',
          content: data.reply,
          sources: data.sources || [],
          recommendedProducts: data.recommendedProducts || []
        }
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: 'e-' + Date.now(),
          role: 'ASSISTANT',
          content: extractErrorMessage(err, 'Unable to reach AI assistant right now.'),
          sources: [],
          recommendedProducts: []
        }
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleClear = async () => {
    try {
      await api.delete(`/chat/history/${encodeURIComponent(sessionId)}`);
    } catch {
      // ignore
    }
    const nextId = 'chat-' + Math.random().toString(36).slice(2, 12);
    localStorage.setItem(SESSION_KEY, nextId);
    setSessionId(nextId);
    setMessages([]);
  };

  const toggleSources = (msgId) => {
    setExpandedSources((prev) => ({ ...prev, [msgId]: !prev[msgId] }));
  };

  return (
    <>
      {!open && (
        <button
          type="button"
          className="chat-fab"
          onClick={() => setOpen(true)}
          aria-label="Open E Store AI Shopping Assistant"
        >
          <Sparkles size={18} />
          <span>Ask AI</span>
        </button>
      )}

      {open && (
        <section className="chat-drawer card" aria-label="E Store RAG AI Assistant">
          <div className="chat-drawer-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <span className="chat-avatar">
                <Bot size={18} />
              </span>
              <div>
                <div style={{ fontWeight: 800, fontSize: '0.95rem', color: '#fff' }}>
                  E Store RAG Assistant
                </div>
                <div style={{ fontSize: '0.7rem', color: '#c7d2fe', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                  <Database size={11} /> {engineUsed}
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
              <button
                type="button"
                className="chat-icon-btn"
                onClick={handleClear}
                title="Clear conversation"
                aria-label="Clear conversation"
              >
                <Trash2 size={15} />
              </button>
              <button
                type="button"
                className="chat-icon-btn"
                onClick={() => setOpen(false)}
                title="Minimize"
                aria-label="Close chat"
              >
                <X size={17} />
              </button>
            </div>
          </div>

          <div className="chat-messages" ref={scrollRef}>
            {messages.length === 0 && (
              <div style={{ padding: '0.5rem 0.25rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <div className="chat-bubble assistant">
                  Hi! I&apos;m your lightweight <strong>RAG Shopping Assistant</strong>. I retrieve live product specs, INR prices, stock counts, store policies, and your order updates directly from MySQL.
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                  {STARTER_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      className="chat-prompt-chip"
                      onClick={() => sendMessage(prompt)}
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((m) => (
              <div key={m.id} style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                <div className={`chat-bubble ${m.role === 'USER' ? 'user' : 'assistant'}`}>
                  {renderFormattedText(m.content)}
                </div>

                {m.role === 'ASSISTANT' && m.recommendedProducts?.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', paddingLeft: '0.2rem' }}>
                    {m.recommendedProducts.map((p) => (
                      <div key={p.id} className="chat-product-card">
                        <img
                          src={p.imageUrl || ''}
                          alt={p.name}
                          onError={handleImageError}
                        />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <Link
                            to={`/products/${p.id}`}
                            style={{ fontWeight: 700, fontSize: '0.82rem', display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}
                          >
                            {p.name}
                          </Link>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                            <strong>{formatCurrency(p.price)}</strong> ·{' '}
                            <span style={{ color: p.stockQuantity > 0 ? 'var(--success)' : 'var(--danger)' }}>
                              {p.stockQuantity > 0 ? `${p.stockQuantity} left` : 'Out of stock'}
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          style={{ padding: '0.32rem 0.55rem' }}
                          disabled={p.stockQuantity <= 0}
                          onClick={() => addToCart(p, 1)}
                          title="Add to cart"
                        >
                          <ShoppingCart size={13} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {m.role === 'ASSISTANT' && m.sources?.length > 0 && (
                  <div style={{ paddingLeft: '0.2rem' }}>
                    <button
                      type="button"
                      onClick={() => toggleSources(m.id)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--text-muted)',
                        fontSize: '0.74rem',
                        fontWeight: 600,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.25rem',
                        cursor: 'pointer',
                        padding: 0
                      }}
                    >
                      <span>Retrieved {m.sources.length} RAG sources</span>
                      {expandedSources[m.id] ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                    </button>
                    {expandedSources[m.id] && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', marginTop: '0.35rem' }}>
                        {m.sources.map((s) => (
                          <div key={s.id} style={{ fontSize: '0.73rem', background: 'var(--surface-muted)', padding: '0.4rem 0.55rem', borderRadius: 6, color: 'var(--text-secondary)' }}>
                            <strong style={{ color: 'var(--primary)' }}>[{s.type} · {Math.round(s.score * 100)}%]</strong> {s.title}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}

            {sending && (
              <div className="chat-bubble assistant" style={{ opacity: 0.75 }}>
                Searching catalog &amp; generating answer...
              </div>
            )}
          </div>

          <form
            className="chat-input-bar"
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
          >
            <input
              type="text"
              className="form-input"
              placeholder="Ask about products, ₹ budget, orders..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={sending}
              style={{ height: 38, fontSize: '0.86rem' }}
            />
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={sending || !input.trim()}
              style={{ height: 38, padding: '0 0.85rem' }}
              aria-label="Send message"
            >
              <Send size={15} />
            </button>
          </form>
        </section>
      )}
    </>
  );
}
