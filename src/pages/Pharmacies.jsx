import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { useClinic } from '../clinicContext.js'
import { formatDateTime } from '../lib/format.js'

/** Metres under a kilometre, kilometres above (for example "350 m", "1.2 km"). */
function distanceText(meters) {
  return meters < 1000 ? `${meters} m` : `${(meters / 1000).toFixed(1)} km`
}

/** Pharmacies near the clinic. "Update the list" asks Google once; the saved list stays on screen if that fails. */
export default function Pharmacies() {
  const clinic = useClinic()
  const [result, setResult] = useState(null)
  const [updating, setUpdating] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    let stale = false
    api.pharmacies()
      .then((r) => { if (!stale) setResult(r) })
      .catch((err) => { if (!stale) setError(err) })
    return () => { stale = true }
  }, [])

  async function update() {
    setUpdating(true)
    setError(null)
    try {
      setResult(await api.refreshPharmacies())
    } catch (err) {
      setError(err)
    } finally {
      setUpdating(false)
    }
  }

  return (
    <div className="page narrow">
      <h1>Pharmacies nearby</h1>
      <p className="muted">
        Distances are measured from the clinic.
        {result?.updatedAt && ` Last updated ${formatDateTime(result.updatedAt, clinic.timeZoneId)}.`}
      </p>

      {result?.message && <p className="muted">{result.message}</p>}
      {error && <p className="error">{error.message}</p>}
      {result && result.pharmacies.length === 0 && <p className="muted">No pharmacies are saved yet. Press “Update the list” to load them.</p>}

      <ul>
        {result?.pharmacies.map((p) => (
          <li key={`${p.name}|${p.address}`}>
            <strong>{p.name}</strong>
            <div>{p.address}</div>
            {p.distanceMeters != null && <span className="muted small">{distanceText(p.distanceMeters)}</span>}
          </li>
        ))}
      </ul>

      <button type="button" onClick={update} disabled={updating}>
        {updating ? 'Updating…' : 'Update the list'}
      </button>
    </div>
  )
}
