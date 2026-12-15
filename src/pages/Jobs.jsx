import { useCallback, useEffect, useState } from 'react'
import { api } from '../api.js'

const STATUS_LABEL = {
  queued: 'Waiting',
  running: 'Running',
  stuck: 'Stuck: taken back at the next try',
  done: 'Done',
  failed: 'Failed after 5 tries',
}

const KIND_LABEL = {
  confirm: 'Booking confirmation',
  cancel_note: 'Cancellation note',
  test: 'Test job',
}

// Background work: each job with its kind, status and retries. No patient details are shown.
export default function Jobs() {
  const [jobs, setJobs] = useState(null)
  const [error, setError] = useState(null)
  const [checkedAt, setCheckedAt] = useState(null)
  const [testNote, setTestNote] = useState(null)
  const [testing, setTesting] = useState(false)

  const load = useCallback(() => {
    setError(null)
    api.jobs().then((list) => {
      setJobs(list)
      setCheckedAt(new Date())
    }).catch(setError)
  }, [])

  useEffect(load, [load])

  // While a job is running or stuck, look again every 2 seconds so the change shows without a click
  const watching = jobs?.some((j) => j.state === 'running' || j.state === 'stuck') ?? false
  useEffect(() => {
    if (!watching) return undefined
    const timer = setInterval(load, 2000)
    return () => clearInterval(timer)
  }, [watching, load])

  function startTest() {
    setTesting(true)
    setTestNote(null)
    api.startStuckTest().then(() => {
      setTestNote('Test job started. It shows Running for 20 seconds, then Stuck, and the worker takes it back.')
      load()
    }).catch((err) => setTestNote(err.message)).finally(() => setTesting(false))
  }

  return (
    <div className="page">
      <h1>Background jobs</h1>
      <p>The 50 newest. A job that fails is tried again later, up to five times.</p>
      {error && <p className="error">{error.message}</p>}
      {!jobs && !error && <div className="spinner" aria-label="Loading" />}
      {jobs && jobs.length === 0 && <p>No jobs yet. Book a visit to see one here.</p>}
      {jobs && jobs.length > 0 && (
        <table>
          <thead>
            <tr><th>Job</th><th>Kind</th><th>Status</th><th>Attempts</th><th>Next try</th><th>Last error</th></tr>
          </thead>
          <tbody>
            {jobs.map((j) => (
              <tr key={j.id}>
                <td>{j.id}</td>
                <td>{KIND_LABEL[j.kind] ?? j.kind}</td>
                <td>{j.state === 'stuck' ? <strong>{STATUS_LABEL.stuck}</strong> : STATUS_LABEL[j.state] ?? j.state}</td>
                <td>{j.attempts}</td>
                <td>{j.state === 'queued' ? new Date(j.nextTry).toLocaleString() : '—'}</td>
                <td>{j.lastError || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <button type="button" onClick={load}>Refresh</button>{' '}
      <button type="button" onClick={startTest} disabled={testing}>Run a test job that gets stuck</button>
      {testNote && <p>{testNote}</p>}
      {checkedAt && <p>Last checked: {checkedAt.toLocaleTimeString()}</p>}
    </div>
  )
}
