import { useState } from 'react'
import { api } from '../api.js'

// Made-up rows: the names and phone numbers are not real patients.
const SAMPLE = `patient,phone,date,time,service
Test Patient One,050 000 0001,2026-12-20,10:00,General consultation
Test Patient Two,050 000 0002,2026-12-20,25:70,General consultation
Test Patient Three,050 000 0003,2026-13-40,11:00,General consultation
Test Patient Four,,2026-12-21,09:30,Physiotherapy session
Test Patient Five,050 000 0005,2026-12-21,09:30,Unknown service
Test Patient Six,050 000 0006,2026-12-21,14:15,Physiotherapy session
Test Patient Seven,050 000 0007,2026-03-27,02:30,General consultation
Test Patient Eight,050 000 0008,2026-10-25,01:30,General consultation`

/** Checks a pasted visit list row by row. Nothing is saved yet. */
export default function ImportCheck() {
  const [csv, setCsv] = useState(SAMPLE)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const [checking, setChecking] = useState(false)

  async function check() {
    setChecking(true)
    setError(null)
    try {
      setResult(await api.checkImport(csv))
    } catch (err) {
      setResult(null)
      setError(err)
    } finally {
      setChecking(false)
    }
  }

  const ready = result?.filter((r) => r.result === 'Ready').length ?? 0

  return (
    <div className="page">
      <h1>Old system import check</h1>
      <p className="muted">
        Paste the visit list from the old system: a spreadsheet saved as comma-separated text, with the column names on the first line.
        Each row is marked ready or refused, with the reason. Nothing is saved yet.
      </p>

      <textarea rows={10} value={csv} onChange={(e) => setCsv(e.target.value)} />
      <button type="button" onClick={check} disabled={checking}>
        {checking ? 'Checking…' : 'Check the list'}
      </button>

      {error && <p className="error">{error.message}</p>}

      {result && (
        <>
          <p>{ready} ready, {result.length - ready} refused</p>
          <table>
            <thead>
              <tr>
                <th>Row</th>
                <th>Patient</th>
                <th>Date</th>
                <th>Time</th>
                <th>Service</th>
                <th>Result</th>
                <th>Reason</th>
              </tr>
            </thead>
            <tbody>
              {result.map((r) => (
                <tr key={r.row}>
                  <td>{r.row}</td>
                  <td>{r.patient}</td>
                  <td>{r.date}</td>
                  <td>{r.time}</td>
                  <td>{r.service}</td>
                  <td>{r.result}</td>
                  <td>{r.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  )
}
