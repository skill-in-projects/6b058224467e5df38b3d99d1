import { useCallback, useEffect, useState } from 'react'
import { api } from '../api.js'

const STATUS_LABEL = {
  queued: 'Waiting',
  running: 'Running',
  stuck: 'Stuck: taken back at the next try',
  done: 'Done',
  failed: 'Failed after 5 tries',
}

// Background work: each booking's confirmation job, with its status and retries. No patient details are shown.
export default function Jobs() {
  const [jobs, setJobs] = useState(null)
  const [error, setError] = useState(null)
  const [checkedAt, setCheckedAt] = useState(null)

  const load = useCallback(() => {
    setError(null)
    api.jobs().then((list) => {
      setJobs(list)
      setCheckedAt(new Date())
    }).catch(setError)
  }, [])

  useEffect(load, [load])

  return (
    <div className="page">
      <h1>Booking confirmations</h1>
      <p>The 50 newest. A confirmation that fails is tried again later, up to five times.</p>
      {error && <p className="error">{error.message}</p>}
      {!jobs && !error && <div className="spinner" aria-label="Loading" />}
      {jobs && jobs.length === 0 && <p>No confirmations yet. Book a visit to see one here.</p>}
      {jobs && jobs.length > 0 && (
        <table>
          <thead>
            <tr><th>Job</th><th>Status</th><th>Attempts</th><th>Next try</th><th>Last error</th></tr>
          </thead>
          <tbody>
            {jobs.map((j) => (
              <tr key={j.id}>
                <td>{j.id}</td>
                <td>{j.state === 'stuck' ? <strong>{STATUS_LABEL.stuck}</strong> : STATUS_LABEL[j.state] ?? j.state}</td>
                <td>{j.attempts}</td>
                <td>{j.state === 'queued' ? new Date(j.nextTry).toLocaleString() : '—'}</td>
                <td>{j.lastError || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <button type="button" onClick={load}>Refresh</button>
      {checkedAt && <p>Last checked: {checkedAt.toLocaleTimeString()}</p>}
    </div>
  )
}
