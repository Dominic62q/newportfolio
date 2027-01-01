import { useState } from 'react'
import emailjs from '@emailjs/browser'

const EMAIL = 'dominicquainoo62@gmail.com'

export default function Contact() {
  const [form, setForm] = useState({ name: '', email: '', message: '' })
  const [status, setStatus] = useState({ type: '', message: '' })
  const [sending, setSending] = useState(false)
  const [copied, setCopied] = useState(false)

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      window.location.href = `mailto:${EMAIL}`
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSending(true)
    setStatus({ type: '', message: '' })
    try {
      await emailjs.send(
        import.meta.env.VITE_EMAILJS_SERVICE_ID,
        import.meta.env.VITE_EMAILJS_TEMPLATE_ID,
        {
          from_name: form.name,
          from_email: form.email,
          message: form.message,
          to_email: EMAIL,
        },
        import.meta.env.VITE_EMAILJS_PUBLIC_KEY,
      )
      setStatus({ type: 'success', message: "Message sent. I'll get back to you soon." })
      setForm({ name: '', email: '', message: '' })
    } catch {
      setStatus({ type: 'error', message: `Failed to send. Email me directly at ${EMAIL}` })
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="stack-list">
      <h2 className="sr-only">Contact</h2>

      <section className="panel rise">
        <h3>Say hello</h3>
        <p>For roles or projects, email me or use the form.</p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <a href={`mailto:${EMAIL}`} className="link-u break-all font-medium text-ink">
            {EMAIL}
          </a>
          <button type="button" onClick={copyEmail} className="chip-btn">
            <span aria-live="polite">{copied ? 'Copied ✓' : 'Copy'}</span>
          </button>
        </div>
      </section>

      <form onSubmit={handleSubmit} className="panel rise form" style={{ '--d': '0.08s' }} aria-label="Send a message">
        <div className="grid gap-4 sm:grid-cols-2">
          <label>
            Name
            <input name="name" type="text" required value={form.name} onChange={handleChange} autoComplete="name" />
          </label>
          <label>
            Email
            <input
              name="email"
              type="email"
              required
              value={form.email}
              onChange={handleChange}
              autoComplete="email"
              inputMode="email"
            />
          </label>
        </div>
        <label>
          Message
          <textarea name="message" required rows={5} value={form.message} onChange={handleChange} />
        </label>
        <div className="flex flex-wrap items-center gap-4">
          <button type="submit" disabled={sending} className="send">
            {sending ? 'Sending…' : 'Send message'}
          </button>
          {status.message && (
            <p
              role={status.type === 'error' ? 'alert' : 'status'}
              aria-atomic="true"
              className={`text-sm ${status.type === 'success' ? 'text-signal' : 'text-destructive'}`}
            >
              {status.message}
            </p>
          )}
        </div>
      </form>
    </div>
  )
}
