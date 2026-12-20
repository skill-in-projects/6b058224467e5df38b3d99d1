import { useEffect, useState } from 'react'
import { api } from '../api.js'

// Made-up practice rows: the SKUs, names and prices are not from a real supplier.
const SAMPLE = `sku,name,qty,unit_price,currency
NW-1001,Hex bolt M8,240,0.12,EUR
NW-1002,Hex nut M8,0,0.05,EUR
NW-1003,Washer M8,-5,0.03,EUR
NW-1004,Spring washer M8,120,,EUR
nw-1005,Threaded rod M8 1m,30,2.40,EUR
NW-1006,Wing nut M8,75,0.31,USD
NW-1007,Anchor bolt M10,15,1.85,EUR
NW-1008,Lock nut M10,1200,0.09,EUR
NW-1009,Eye bolt M10,8 pcs,3.20,EUR
NW-1010,Carriage bolt M10,60,0.95,EUR`

/** Loads a supplier stock file. Rows that pass the checks update the inventory; the others are kept aside with a reason. */
export default function SupplierStock() {
  const [csv, setCsv] = useState(SAMPLE)
  const [state, setState] = useState(null)
  const [summary, setSummary] = useState(null)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api.supplierStockState().then(setState).catch(setError)
  }, [])

  async function chooseFile(event) {
    const file = event.target.files?.[0]
    if (file) setCsv(await file.text())
  }

  async function importFile() {
    setBusy(true)
    setError(null)
    try {
      setSummary(await api.importSupplierStock(csv))
      setState(await api.supplierStockState())
    } catch (err) {
      setSummary(null)
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="page">
      <h1>Supplier stock import</h1>
      <p className="muted">
        Load a supplier stock file (columns: sku, name, qty, unit_price, currency). Each row is checked first. Rows that pass update
        the inventory by SKU; the others are kept aside with the reason.
      </p>

      <label>
        <span>Stock file (CSV)</span>
        <input type="file" accept=".csv,text/csv" onChange={chooseFile} />
      </label>
      <textarea rows={10} value={csv} onChange={(e) => setCsv(e.target.value)} />
      <button type="button" className="primary" onClick={importFile} disabled={busy}>
        {busy ? 'Loading…' : 'Load the file'}
      </button>

      {error && <p className="error">{error.message}</p>}
      {summary && <p>{summary.loaded} rows loaded, {summary.keptAside} kept aside</p>}

      {state && (
        <>
          <h2>Kept aside</h2>
          {state.keptAside.length === 0 ? (
            <p className="muted">Nothing kept aside.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Row</th>
                  <th>SKU</th>
                  <th>Name</th>
                  <th>Qty</th>
                  <th>Unit price</th>
                  <th>Currency</th>
                  <th>Reason</th>
                </tr>
              </thead>
              <tbody>
                {state.keptAside.map((r) => (
                  <tr key={r.row}>
                    <td>{r.row}</td>
                    <td>{r.sku}</td>
                    <td>{r.name}</td>
                    <td>{r.qty}</td>
                    <td>{r.unitPrice}</td>
                    <td>{r.currency}</td>
                    <td>{r.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <h2>Inventory</h2>
          <table>
            <thead>
              <tr>
                <th>SKU</th>
                <th>Name</th>
                <th>Stock</th>
                <th>Price EUR</th>
              </tr>
            </thead>
            <tbody>
              {state.inventory.map((item) => (
                <tr key={item.sku}>
                  <td>{item.sku}</td>
                  <td>{item.name}</td>
                  <td>{item.stock}</td>
                  <td>{Number(item.priceEur).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  )
}
