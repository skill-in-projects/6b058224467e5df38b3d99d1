import { useState } from 'react'
import { api } from '../api.js'

const VISITS_FILE = 'practice/visits.csv'
const QUESTIONS_FILE = 'practice/questions.csv'

const fileUrl = (name) => `${import.meta.env.BASE_URL}${name}`

/** Reads a simple comma-separated file (its first line holds the column names) into one object per row. */
async function readCsv(name) {
  const response = await fetch(fileUrl(name))
  if (!response.ok) throw new Error('The practice file could not be opened.')
  const [header, ...lines] = (await response.text()).trim().split(/\r?\n/)
  const columns = header.split(',').map((c) => c.trim())
  return lines.map((line) => {
    const cells = line.split(',').map((c) => c.trim())
    return Object.fromEntries(columns.map((c, i) => [c, cells[i]]))
  })
}

/** "Ask about bookings": a question in plain words, answered from the practice visits (totals only, no names). */
export default function AskBookings() {
  const [loaded, setLoaded] = useState(false)
  const [questions, setQuestions] = useState([])
  const [text, setText] = useState('')
  const [answer, setAnswer] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  async function run(action) {
    setBusy(true)
    setError(null)
    try {
      await action()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const loadPractice = () => run(async () => {
    const rows = await readCsv(VISITS_FILE)
    await api.loadPracticeVisits(rows.map((r) => ({
      id: Number(r.id), service: r.service, practitioner: r.practitioner, date: r.date, time: r.time, minutes: Number(r.minutes), status: r.status,
    })))
    setQuestions((await readCsv(QUESTIONS_FILE)).map((r) => r.question))
    setAnswer(null)
    setLoaded(true)
  })

  const startOver = () => run(async () => {
    await api.clearPracticeVisits()
    setLoaded(false)
    setQuestions([])
    setAnswer(null)
    setText('')
  })

  const ask = (question) => run(async () => {
    setText(question)
    setAnswer(await api.askBookings(question))
  })

  return (
    <section className="step">
      <h2>Ask about bookings</h2>
      <p className="muted small">Practice data: made-up visits, kept apart from real bookings. Answers show totals only.</p>
      <p className="small">
        <a href={fileUrl(VISITS_FILE)} target="_blank" rel="noreferrer">Open the visits file</a>
        {' · '}
        <a href={fileUrl(QUESTIONS_FILE)} target="_blank" rel="noreferrer">Open the questions file</a>
      </p>

      {!loaded && <button type="button" onClick={loadPractice} disabled={busy}>Load the practice visits</button>}

      {loaded && (
        <>
          <form onSubmit={(e) => { e.preventDefault(); ask(text) }}>
            <label>
              Your question
              <input value={text} onChange={(e) => setText(e.target.value)} maxLength={300} placeholder="How many visits do we have next week?" />
            </label>
            <button type="submit" disabled={busy || !text.trim()}>Ask</button>
          </form>

          <ul className="small">
            {questions.map((q) => (
              <li key={q}>
                <button type="button" className="link" onClick={() => ask(q)} disabled={busy}>Ask: {q}</button>
              </li>
            ))}
          </ul>

          {answer && <Answer answer={answer} />}

          <button type="button" className="link" onClick={startOver} disabled={busy}>Start over</button>
        </>
      )}

      {busy && <div className="spinner" aria-label="Loading" />}
      {error && <p className="error">{error}</p>}
    </section>
  )
}

function Answer({ answer }) {
  if (answer.status !== 'answered') return <p className="muted">{answer.message}</p>
  return (
    <div>
      <table>
        <thead><tr>{answer.columns.map((c) => <th key={c}>{c}</th>)}</tr></thead>
        <tbody>
          {answer.rows.map((row, i) => (
            <tr key={i}>{row.map((value, j) => <td key={j}>{value === null ? '' : String(value)}</td>)}</tr>
          ))}
        </tbody>
      </table>
      {answer.truncated && <p className="muted small">Only the first 100 rows are shown.</p>}
      <details>
        <summary>Show the query it wrote</summary>
        <pre>{answer.sql}</pre>
      </details>
    </div>
  )
}
