import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api.js'
import { formatDuration, formatPrice } from '../lib/format.js'

// Search by meaning: the answer is written only from the treatments shown under it.
export default function TreatmentSearch() {
  const [question, setQuestion] = useState('')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)

  async function search(event) {
    event.preventDefault()
    const text = question.trim()
    if (!text) return
    setBusy(true)
    setError(null)
    try {
      setResult(await api.searchTreatments(text))
    } catch (err) {
      setResult(null)
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="treatment-search">
      <h2>Not sure which treatment you need?</h2>
      <p className="muted small">Ask in your own words, for example &ldquo;something for back pain&rdquo;.</p>
      <form className="treatment-search-form" onSubmit={search}>
        <input
          type="text"
          aria-label="Your question"
          value={question}
          maxLength={300}
          placeholder="Something for back pain"
          onChange={(e) => setQuestion(e.target.value)}
        />
        <button className="primary" type="submit" disabled={busy || !question.trim()}>
          {busy ? 'Searching...' : 'Search'}
        </button>
      </form>

      {error && <p className="error">{error.message}</p>}

      {result && (
        <div className="treatment-result">
          {result.notice && <p className="muted small">{result.notice}</p>}
          {result.answer && <p className="treatment-answer">{result.answer}</p>}
          {result.treatments.length === 0 && !result.answer && <p className="muted">No treatment matches that question.</p>}
          {result.treatments.length > 0 && (
            <>
              <p className="muted small">{result.answer ? 'Treatments this answer is based on' : 'Closest treatments'}</p>
              <div className="cards compact">
                {result.treatments.map((t) => (
                  <Link key={t.id} to={`/book/${t.id}`} className="card service-card">
                    <h3>{t.name}</h3>
                    <p>{t.description}</p>
                    <div className="meta">
                      <span>{formatDuration(t.durationMinutes)}</span>
                      <span>{formatPrice(t.priceCents)}</span>
                    </div>
                  </Link>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </section>
  )
}
