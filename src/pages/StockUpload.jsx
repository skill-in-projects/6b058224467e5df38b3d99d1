import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api.js'

// Made-up practice rows: the SKUs, names and prices are not from a real supplier.
const SAMPLE = `sku,name,warehouse,quantity,unit_price
NL-1001,Steel shelf bracket,TLV,120,4.50
NL-1002,Wall anchor pack,TLV,0,2.10
NL-1003,Cable ties 100pc,TLV,-4,3.20
NL-1004,Hinge set,TLV,35,0.00
NL-1005,Door handle,TLV,,7.90
NL-1006,Drawer slide,TLV,60,12.00
NL-9999,Test item do not sell,TLV,1,1.00
NL-1007,Corner brace,HFA,40,1.80
NL-1008,Shelf pin pack,TLV,"1,200",0.60`

/** Loads a supplier file. Rows that pass the checks go to Shop stock; the others are listed with the reason. */
export default function StockUpload() {
  const [csv, setCsv] = useState(SAMPLE)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api.shopStockState().then((state) => setResult(state.lastUpload)).catch(setError)
  }, [])

  async function chooseFile(event) {
    const file = event.target.files?.[0]
    if (file) setCsv(await file.text())
  }

  async function loadFile() {
    setBusy(true)
    setError(null)
    try {
      setResult(await api.uploadShopStock(csv))
    } catch (err) {
      setResult(null)
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="page">
      <h1>Upload</h1>
      <p className="muted">
        Load a supplier stock file (columns: sku, name, warehouse, quantity, unit_price). A row loads when its SKU is filled in,
        its quantity is a whole number and its unit price is a plain number. The other rows are listed below with the reason.
      </p>
      <p className="small muted">Practice data: the file and the items are made up.</p>

      <label>
        <span>Stock file (CSV)</span>
        <input type="file" accept=".csv,text/csv" onChange={chooseFile} />
      </label>
      <textarea rows={11} value={csv} onChange={(e) => setCsv(e.target.value)} />
      <button type="button" className="primary" onClick={loadFile} disabled={busy}>
        {busy ? 'Loading…' : 'Load the file'}
      </button>

      {error && <p className="error">{error.message}</p>}

      {result && (
        <>
          <h2>Result</h2>
          <p>
            <strong>{result.loaded}</strong> loaded, <strong>{result.rejected}</strong> rejected
          </p>
          <p>
            <Link to="/shop-stock">Go to Shop stock</Link>
          </p>

          {result.rejects.length === 0 ? (
            <p className="muted">No rows were rejected.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Row</th>
                  <th>SKU</th>
                  <th>Name</th>
                  <th>Warehouse</th>
                  <th>Quantity</th>
                  <th>Unit price</th>
                  <th>Reason</th>
                </tr>
              </thead>
              <tbody>
                {result.rejects.map((r) => (
                  <tr key={r.row}>
                    <td>{r.row}</td>
                    <td>{r.sku}</td>
                    <td>{r.name}</td>
                    <td>{r.warehouse}</td>
                    <td>{r.quantity}</td>
                    <td>{r.unitPrice}</td>
                    <td>{r.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}
    </div>
  )
}
