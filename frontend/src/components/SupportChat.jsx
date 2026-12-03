import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import askLogin, { loginMessageFor } from '../utils/askLogin';
import './SupportChat.css';
import { useDialog } from '../components/DialogProvider';

// "Ask Fenaria" support panel: Home (order status, FAQ search), Messages (the assistant chat,
// ported from Art/user/views/partials/footer.ejs, socket.io replaced by POST /api/chat) and Help (FAQ + contact).

// ---------- FAQ (matches how the shop actually works) ----------
const FAQ = [
    { group: 'Orders', q: 'How do I track my order?', a: 'Open My Orders to see every order with its current status and estimated delivery. You can also ask the assistant in Messages: "Track my order".' },
    { group: 'Orders', q: 'Can I cancel my order?', a: 'Yes, while the order is Pending or Processing. Go to My Orders and tap Cancel Order, or ask the assistant. Once shipped it can no longer be cancelled.' },
    { group: 'Returns & Refunds', q: 'How do returns work?', a: 'Delivered orders can be returned once. Choose a reason in My Orders (Return Order) or through the assistant. Our delivery partner picks it up in about 3 days.' },
    { group: 'Returns & Refunds', q: 'Which reasons are accepted for a return?', a: 'Different art than ordered, a defective product, not liking the piece, or any other reason you describe.' },
    { group: 'Custom Art', q: 'How do I order custom art?', a: 'Open Custom Art, upload a reference photo, pick the size (A4, A3, A2), style (Black & White or Color) and number of subjects, then add your shipping details.' },
    { group: 'Custom Art', q: 'How much does custom art cost?', a: 'Black & White starts at ₹1,000 and Color at ₹2,000 for A4. A3 is 1.5× and A2 is 2× that price, per subject. Orders up to ₹1,000 add ₹100 shipping.' },
    { group: 'Custom Art', q: 'How do I follow my custom art?', a: 'My Orders → Custom Art shows each request and whether an artist is working on it. The assistant can also "Track custom art".' },
    { group: 'Payment', q: 'Which payment methods do you accept?', a: 'Cash on Delivery. You pay when your artwork arrives.' },
    { group: 'Payment', q: 'Is shipping free?', a: 'Store orders over ₹1,000 ship free.' },
    { group: 'Account', q: 'How do I update my address?', a: 'Enter the new address at checkout. It is saved as your default for next time.' }
];
const FAQ_GROUPS = [...new Set(FAQ.map((f) => f.group))];
const shortId = (id) => String(id).slice(-6).toUpperCase();
const fmtDate = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

const loadHistory = (key) => {
    try {
        const saved = JSON.parse(localStorage.getItem(key));
        return Array.isArray(saved) ? saved : [];
    } catch {
        localStorage.removeItem(key); // corrupt history
        return [];
    }
};

// Bot text supports only **bold** and newlines; everything else renders as plain text
const formatText = (text) => String(text || '').split('\n').map((line, i) => (
    <React.Fragment key={i}>
        {i > 0 && <br />}
        {line.split(/\*\*(.*?)\*\*/g).map((part, j) => (j % 2 ? <strong key={j}>{part}</strong> : part))}
    </React.Fragment>
));

const optionParts = (opt) => (typeof opt === 'object' && opt ? [opt.label, opt.action] : [opt, opt]);

// Same icon/colour rules as the old appendMessage()
const optionStyle = (label, action) => {
    const isCancel = action.startsWith('Cancel ORD-') || action.startsWith('Confirm Cancel');
    if (!(action.startsWith('ORD-') || action.startsWith('REQ-') || isCancel)) return { btn: 'btn-outline-dark', icon: null };
    let icon = 'bi-box-seam';
    if (action.startsWith('REQ-')) icon = 'bi-brush';
    if (isCancel) icon = 'bi-x-circle';
    if (label.toLowerCase() === 'no') icon = 'bi-arrow-left-circle';
    return { btn: isCancel || label.toLowerCase() === 'yes' ? 'btn-outline-danger' : 'btn-outline-primary', icon };
};

// Latest order worth showing: an active one first, otherwise the most recent
const pickOrder = (orders) => orders.find((o) => !['Delivered', 'Cancelled', 'Returned'].includes(o.status)) || orders[0];
const ORDER_TONE = { Delivered: 'success', Cancelled: 'danger', 'Return Requested': 'warning', Returned: 'secondary' };

const CUSTOM_STEPS = ['Requested', 'Assigned', 'In Progress', 'Delivered'];
const customStep = (r) => {
    if (['Delivered', 'Completed'].includes(r.status)) return 3;
    if (r.artist_status === 'In Progress' || r.status === 'In Progress') return 2;
    if (r.assigned_artist) return 1;
    return 0;
};

const SupportChat = () => {
    const dialog = useDialog();
    const navigate = useNavigate();
    const { user } = useAuth();
    const isCustomer = user?.role === 'customer';
    const storageKey = `fenaria_chat_history_${user?._id || 'guest'}`;
    const [open, setOpen] = useState(false);
    const [tab, setTab] = useState('home');
    const [messages, setMessages] = useState(() => loadHistory(storageKey));
    const [loadedKey, setLoadedKey] = useState(storageKey);
    const [input, setInput] = useState('');
    const [inlineValue, setInlineValue] = useState('');
    const [busy, setBusy] = useState(false);
    const [summary, setSummary] = useState(null); // { order, custom, pendingReview }
    const [artists, setArtists] = useState([]);
    const [search, setSearch] = useState('');
    const [openFaq, setOpenFaq] = useState(null);
    const bodyRef = useRef(null);

    // Switch history when a different user signs in (state adjusted during render, no effect)
    if (loadedKey !== storageKey) {
        setLoadedKey(storageKey);
        setMessages(loadHistory(storageKey));
        setSummary(null);
    }

    useEffect(() => {
        if (bodyRef.current) bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
    }, [messages, busy, open, tab]);

    // Home tab data: refreshed each time the panel opens
    useEffect(() => {
        if (!open) return;
        if (!artists.length) {
            axiosClient.get('/artists').then(({ data }) => setArtists(data.artists || [])).catch(() => {});
        }
        if (!isCustomer) return;
        Promise.all([axiosClient.get('/orders'), axiosClient.get('/reviews/pending').catch(() => null)])
            .then(([o, r]) => {
                const custom = (o.data.customRequests || []).find((c) => customStep(c) < 3);
                setSummary({ order: pickOrder(o.data.orders || []), custom, pendingReview: r?.data.items?.[0] || null });
            })
            .catch(() => setSummary({}));
    }, [open, isCustomer, artists.length]);

    const append = (msg) => setMessages(prev => {
        const next = [...prev, msg];
        try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* storage full/blocked: keep in memory */ }
        return next;
    });

    const send = async (actionText, displayLabel) => {
        const text = String(actionText || '').trim();
        if (!text || busy) return;
        append({ text: displayLabel || text, sender: 'user' });
        setInlineValue('');
        setBusy(true);
        try {
            const { data } = await axiosClient.post('/chat', { text: text.slice(0, 500) });
            const reply = data.reply;
            append(typeof reply === 'string'
                ? { text: reply, sender: 'bot' }
                : { text: reply?.text, sender: 'bot', options: reply?.options || [], forceInput: reply?.forceInput || null });
        } catch (error) {
            append({ text: error.response?.data?.reply || error.response?.data?.message || 'Sorry, I ran into an issue.', sender: 'bot' });
        } finally {
            setBusy(false);
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        send(input);
        setInput('');
    };

    const clearChat = async () => {
        if (!(await dialog.confirm({ title: 'Clear chat?', message: 'Are you sure you want to completely clear the chat history?', confirmText: 'Clear', icon: 'bi-trash' }))) return;
        localStorage.removeItem(storageKey);
        setMessages([]);
    };

    // Messages need an account; guests get the login card instead
    const openMessages = (firstText) => {
        if (!isCustomer) return askLogin('Please login to chat with the Fenaria assistant.');
        setTab('messages');
        if (firstText) send(firstText);
    };

    const go = (path) => {
        if (!isCustomer && loginMessageFor(path)) return askLogin(loginMessageFor(path), path);
        setOpen(false);
        navigate(path);
    };

    const faqHits = useMemo(() => {
        const q = search.trim().toLowerCase();
        return q ? FAQ.filter((f) => `${f.q} ${f.a}`.toLowerCase().includes(q)) : FAQ.slice(0, 4);
    }, [search]);

    const showFaq = (item) => { setOpenFaq(item.q); setTab('help'); };

    const renderOption = (opt, k, active, compact) => {
        const [label, action] = optionParts(opt);
        const style = compact ? { btn: 'btn-secondary', icon: null } : optionStyle(String(label), String(action));
        return (
            <button
                key={k}
                type="button"
                className={compact
                    ? `btn ${style.btn} btn-sm w-100${active ? '' : ' opacity-50'}`
                    : `btn ${style.btn} btn-sm rounded-pill fw-semibold text-start px-3${active ? '' : ' opacity-50'}`}
                style={active ? undefined : { cursor: 'not-allowed' }}
                disabled={!active}
                onClick={() => send(action, label)}
            >
                {style.icon && <i className={`bi ${style.icon} me-2`}></i>}{label}
            </button>
        );
    };

    const firstName = user?.name?.split(' ')[0];
    const order = summary?.order;
    const custom = summary?.custom;

    // ---------- Tabs ----------
    const homeTab = (
        <div className="sp-scroll">
            <div className="sp-hero">
                <div className="d-flex justify-content-between align-items-start">
                    <span className="sp-brand">Fenaria ☘︎</span>
                    <div className="sp-avatars" aria-label="Our artists">
                        {(artists.length ? artists : [{ name: 'F' }]).slice(0, 3).map((a, i) => (
                            <span key={i} title={a.name}>{a.name.charAt(0)}</span>
                        ))}
                    </div>
                </div>
                <h3>Hello{firstName ? ` ${firstName}` : ''}! 👋<br />How can we help?</h3>
            </div>

            <div className="sp-cards">
                {/* Order status (customers) / sign-in nudge (guests) */}
                {!isCustomer ? (
                    <button type="button" className="sp-card sp-status" onClick={() => askLogin('Please login to see your orders.')}>
                        <span className="sp-status-icon bg-dark"><i className="bi bi-person-fill"></i></span>
                        <span className="flex-grow-1 text-start">
                            <b>Sign in to track your orders</b>
                            <small>Order updates, returns and custom art progress</small>
                        </span>
                        <i className="bi bi-chevron-right"></i>
                    </button>
                ) : !summary ? (
                    <div className="sp-card sp-status"><span className="spinner-border spinner-border-sm text-secondary"></span><small className="ms-2">Loading your orders…</small></div>
                ) : order ? (
                    <button type="button" className="sp-card sp-status" onClick={() => go('/orders')}>
                        <span className={`sp-status-icon bg-${ORDER_TONE[order.status] || 'dark'}`}><i className="bi bi-box-seam"></i></span>
                        <span className="flex-grow-1 text-start">
                            <b>Order #ORD-{shortId(order._id)}: {order.status}</b>
                            <small>Placed {fmtDate(order.createdAt)} · ₹{order.total_amount}</small>
                        </span>
                        <i className="bi bi-chevron-right"></i>
                    </button>
                ) : (
                    <button type="button" className="sp-card sp-status" onClick={() => go('/')}>
                        <span className="sp-status-icon bg-success"><i className="bi bi-check-lg"></i></span>
                        <span className="flex-grow-1 text-start">
                            <b>No active orders</b>
                            <small>Browse our collection to find your next piece</small>
                        </span>
                        <i className="bi bi-chevron-right"></i>
                    </button>
                )}

                {/* Custom art progress */}
                {custom && (
                    <button type="button" className="sp-card" onClick={() => go('/orders')}>
                        <div className="d-flex align-items-center gap-2 mb-2">
                            <i className="bi bi-brush text-dark"></i>
                            <b className="small">Custom art #REQ-{shortId(custom._id)}</b>
                            <span className="ms-auto sp-muted">{custom.assigned_artist ? 'An artist is on it' : 'Waiting for an artist'}</span>
                        </div>
                        <div className="sp-steps">
                            {CUSTOM_STEPS.map((s, i) => (
                                <div key={s} className={`sp-step ${i <= customStep(custom) ? 'done' : ''}`}>
                                    <span></span><small>{s}</small>
                                </div>
                            ))}
                        </div>
                    </button>
                )}

                {/* Pending review */}
                {summary?.pendingReview && (
                    <button type="button" className="sp-card sp-status" onClick={() => go('/orders')}>
                        <span className="sp-status-icon bg-warning"><i className="bi bi-star-fill"></i></span>
                        <span className="flex-grow-1 text-start">
                            <b>Rate your {summary.pendingReview.title || 'artwork'}</b>
                            <small>Tell us how you liked it</small>
                        </span>
                        <i className="bi bi-chevron-right"></i>
                    </button>
                )}

                {/* Search for help */}
                <div className="sp-card p-0">
                    <label className="sp-search">
                        <input type="search" placeholder="Search for help" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search for help" />
                        <i className="bi bi-search"></i>
                    </label>
                    {faqHits.length ? faqHits.map((f) => (
                        <button type="button" key={f.q} className="sp-link" onClick={() => showFaq(f)}>
                            <span>{f.q}</span><i className="bi bi-chevron-right"></i>
                        </button>
                    )) : (
                        <div className="sp-empty">No results. Try asking the assistant below.</div>
                    )}
                </div>

                {/* Ask a question */}
                <button type="button" className="sp-card sp-status sp-ask" onClick={() => openMessages()}>
                    <span className="flex-grow-1 text-start">
                        <b>Ask a question</b>
                        <small>Our assistant can track, cancel or return orders</small>
                    </span>
                    <i className="bi bi-send-fill sp-send"></i>
                </button>
            </div>
        </div>
    );

    const messagesTab = (
        <>
            <div className="sp-bar">
                <div className="d-flex align-items-center gap-2">
                    <span className="sp-bot-avatar"><i className="bi bi-robot"></i></span>
                    <div><b>Fenaria Assistant</b><small className="d-block">Replies instantly</small></div>
                </div>
                {isCustomer && messages.length > 0 && (
                    <button type="button" className="sp-icon-btn" title="Clear Chat" aria-label="Clear Chat" onClick={clearChat}>
                        <i className="bi bi-trash"></i>
                    </button>
                )}
            </div>

            <div className="support-body p-3 d-flex flex-column gap-3" ref={bodyRef} aria-live="polite">
                {messages.length === 0 && (
                    <div className="sp-welcome">
                        <i className="bi bi-chat-heart"></i>
                        <p>Hi{firstName ? ` ${firstName}` : ''}! Ask me about your orders, returns or custom art.</p>
                        <div className="d-flex flex-wrap gap-2 justify-content-center">
                            {['Track my order', 'Return order', 'Track custom art'].map((t) => (
                                <button type="button" key={t} className="btn btn-outline-dark btn-sm rounded-pill" onClick={() => send(t)}>{t}</button>
                            ))}
                        </div>
                    </div>
                )}
                {messages.map((msg, idx) => {
                    const isUser = msg.sender === 'user';
                    // Only the latest bot message stays clickable, like the old widget
                    const active = idx === messages.length - 1 && !busy;
                    return (
                        <div
                            key={idx}
                            className={`support-message p-3 rounded-4 shadow-sm align-self-${isUser ? 'end bg-dark text-white user-msg' : 'start bg-white text-dark bot-msg'}`}
                        >
                            <p className="mb-0 fw-medium">{isUser ? msg.text : formatText(msg.text)}</p>

                            {!isUser && !msg.forceInput && msg.options?.length > 0 && (
                                <div className="d-flex flex-column gap-2 mt-3">
                                    {msg.options.map((opt, k) => renderOption(opt, k, active, false))}
                                </div>
                            )}

                            {!isUser && msg.forceInput && active && (
                                <form
                                    className="mt-2 p-2 bg-light rounded border"
                                    onSubmit={(e) => { e.preventDefault(); if (inlineValue.trim()) send(msg.forceInput + inlineValue.trim()); }}
                                >
                                    <input
                                        type="text"
                                        className="form-control form-control-sm mb-2"
                                        placeholder="Type your reason here..."
                                        maxLength={400}
                                        autoFocus
                                        value={inlineValue}
                                        onChange={(e) => setInlineValue(e.target.value)}
                                    />
                                    <div className="d-flex gap-2">
                                        <button type="submit" className="btn btn-dark btn-sm w-100">Submit</button>
                                        {(msg.options || []).map((opt, k) => renderOption(opt, k, true, true))}
                                    </div>
                                </form>
                            )}
                        </div>
                    );
                })}

                {busy && (
                    <div className="support-message p-3 rounded-4 shadow-sm align-self-start bg-white text-dark mb-2 bot-msg">
                        <div className="typing-indicator"><span></span><span></span><span></span></div>
                    </div>
                )}
            </div>

            <div className="support-footer p-3 bg-white border-top">
                <form onSubmit={handleSubmit} className="d-flex gap-2 m-0">
                    <input
                        type="text"
                        className="form-control rounded-pill px-4 bg-light border-0 shadow-none"
                        placeholder="Type a message..."
                        autoComplete="off"
                        maxLength={500}
                        aria-label="Type a message"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                    />
                    <button
                        type="submit"
                        className="btn btn-dark rounded-circle d-flex justify-content-center align-items-center shadow-sm send-btn"
                        aria-label="Send"
                        disabled={!input.trim() || busy}
                    >
                        <i className="bi bi-send-fill"></i>
                    </button>
                </form>
            </div>
        </>
    );

    const helpTab = (
        <div className="sp-scroll">
            <div className="sp-bar"><b>Help Center</b></div>
            <div className="sp-cards">
                <div className="sp-card p-0">
                    <label className="sp-search">
                        <input type="search" placeholder="Search for help" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search help articles" />
                        <i className="bi bi-search"></i>
                    </label>
                </div>

                {FAQ_GROUPS.map((group) => {
                    const items = FAQ.filter((f) => f.group === group && (!search.trim() || `${f.q} ${f.a}`.toLowerCase().includes(search.trim().toLowerCase())));
                    if (!items.length) return null;
                    return (
                        <div key={group} className="sp-card p-0">
                            <div className="sp-group">{group}</div>
                            {items.map((f) => (
                                <div key={f.q} className={`sp-faq ${openFaq === f.q ? 'open' : ''}`}>
                                    <button type="button" className="sp-link" aria-expanded={openFaq === f.q} onClick={() => setOpenFaq(openFaq === f.q ? null : f.q)}>
                                        <span>{f.q}</span><i className="bi bi-chevron-down"></i>
                                    </button>
                                    {openFaq === f.q && <p>{f.a}</p>}
                                </div>
                            ))}
                        </div>
                    );
                })}

                <div className="sp-card p-0">
                    <div className="sp-group">Still need help?</div>
                    <button type="button" className="sp-link" onClick={() => openMessages()}>
                        <span><i className="bi bi-chat-dots me-2"></i>Chat with our assistant</span><i className="bi bi-chevron-right"></i>
                    </button>
                    <button type="button" className="sp-link" onClick={() => go('/orders')}>
                        <span><i className="bi bi-box-seam me-2"></i>Go to My Orders</span><i className="bi bi-chevron-right"></i>
                    </button>
                    <a className="sp-link" href="https://www.instagram.com/fena_the_artist01/" target="_blank" rel="noreferrer">
                        <span><i className="bi bi-instagram me-2"></i>Message us on Instagram</span><i className="bi bi-box-arrow-up-right"></i>
                    </a>
                </div>
            </div>
        </div>
    );

    return (
        <div className="support-widget-container">
            <div className={`support-panel shadow-lg${open ? ' show' : ''}`} inert={!open} aria-hidden={!open}>
                <button type="button" className="sp-close" aria-label="Close" onClick={() => setOpen(false)}>
                    <i className="bi bi-x-lg"></i>
                </button>

                <div className="sp-content">
                    {tab === 'home' && homeTab}
                    {tab === 'messages' && messagesTab}
                    {tab === 'help' && helpTab}
                </div>

                <nav className="sp-tabs" aria-label="Support sections">
                    {[['home', 'bi-house-door', 'Home'], ['messages', 'bi-chat-left-text', 'Messages'], ['help', 'bi-question-circle', 'Help']].map(([key, icon, label]) => (
                        <button type="button" key={key} className={tab === key ? 'active' : ''}
                            onClick={() => (key === 'messages' ? openMessages() : setTab(key))} aria-current={tab === key ? 'page' : undefined}>
                            <i className={`bi ${icon}${tab === key ? '-fill' : ''}`}></i>
                            <span>{label}</span>
                        </button>
                    ))}
                </nav>
            </div>

            {/* Floating Button */}
            <button
                type="button"
                className="support-btn shadow-lg d-flex justify-content-center align-items-center"
                aria-label={open ? 'Close support' : 'Ask Fenaria support'}
                onClick={() => setOpen(o => !o)}
            >
                <i className={`bi ${open ? 'bi-x-lg' : 'bi-headset'}`}></i>
            </button>
        </div>
    );
};

export default SupportChat;
