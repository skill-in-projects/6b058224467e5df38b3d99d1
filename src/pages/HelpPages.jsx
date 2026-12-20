import { useEffect, useState } from 'react'
import { api } from '../api.js'

// Practice only: a help page is cut into pieces, and a question finds the closest saved piece. The page text is made up.
export default function HelpPages() {
  const [page, setPage] = useState(null)
  const [text, setText] = useState('')
  const [cutMode, setCutMode] = useState('paragraph')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [question, setQuestion] = useState('')
  const [testing, setTesting] = useState(false)
  const [found, setFound] = useState(null)

  useEffect(() => {
    let stale = false
    api.helpPage()
      .then((p) => {
        if (stale) return
        setPage(p)
        setText(p.body)
        setCutMode(p.cutMode)
      })
      .catch((err) => { if (!stale) setError(err) })
    return () => { stale = true }
  }, [])

  async function save(event) {
    event.preventDefault()
    setSaving(true)
    setError(null)
    try {
      setPage(await api.saveHelpPage(text, cutMode))
    } catch (err) {
      setError(err)
    } finally {
      setSaving(false)
    }
  }

  async function test(event) {
    event.preventDefault()
    const q = question.trim()
    if (!q) return
    setTesting(true)
    setError(null)
    try {
      setFound(await api.searchHelp(q))
    } catch (err) {
      setFound(null)
      setError(err)
    } finally {
      setTesting(false)
    }
  }

  return (
    <div className="page narrow">
      <h1>Help page editor</h1>
      <p className="muted">Practice data: this Refunds page is made up.</p>

      <form onSubmit={save}>
        <label>
          Page text
          <textarea rows={12} style={{ width: '100%' }} value={text} onChange={(e) => setText(e.target.value)} />
        </label>
        <label>
          How to cut the page
          <select value={cutMode} onChange={(e) => setCutMode(e.target.value)}>
            <option value="paragraph">One piece per paragraph (a blank line between pieces)</option>
          </select>
        </label>
        <button className="primary" type="submit" disabled={saving || !text.trim()}>
          {saving ? 'Saving...' : 'Save and cut'}
        </button>
      </form>

      {error && <p className="error">{error.message}</p>}
      {page?.notice && <p className="muted small">{page.notice}</p>}

      {page && (
        <section>
          <h2>Pieces ({page.pieces.length})</h2>
          <ol>
            {page.pieces.map((piece) => (
              <li key={piece.position}>{piece.text}</li>
            ))}
          </ol>
        </section>
      )}

      <section>
        <h2>Test a question</h2>
        <p className="muted small">Finds the single closest piece of the saved page. Save first to test new text.</p>
        <form className="treatment-search-form" onSubmit={test}>
          <input
            type="text"
            aria-label="Test question"
            value={question}
            maxLength={300}
            placeholder="Can I get my money back?"
            onChange={(e) => setQuestion(e.target.value)}
          />
          <button className="primary" type="submit" disabled={testing || !question.trim()}>
            {testing ? 'Searching...' : 'Find the best piece'}
          </button>
        </form>

        {found && (
          <div className="treatment-result">
            {found.notice && <p className="muted small">{found.notice}</p>}
            {found.piece
              ? <p className="treatment-answer">{found.piece.text}</p>
              : <p className="muted">No piece matches that question.</p>}
          </div>
        )}
      </section>
    </div>
  )
}
