import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api.js'

/** The shop's current stock, with counts and prices. The Upload page fills it. */
export default function ShopStock() {
  const [state, setState] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    api.shopStockState().then(setState).catch(setError)
  }, [])

  if (error) return <div className="page"><p className="error">{error.message}</p></div>
  if (!state) return <div className="page"><p className="muted">Loading…</p></div>

  const items = state.inventory
  const units = items.reduce((sum, item) => sum + item.quantity, 0)
  const value = items.reduce((sum, item) => sum + item.quantity * Number(item.unitPrice), 0)

  return (
    <div className="page">
      <h1>Shop stock</h1>
      <p className="muted">Current items with their counts and prices. Practice data: the items are made up.</p>
      <p>
        <Link to="/upload">Load a stock file</Link>
      </p>

      {items.length === 0 ? (
        <p className="muted">No items yet.</p>
      ) : (
        <>
          <p>
            {items.length} items, {units} units in stock, stock value {value.toFixed(2)}
          </p>
          <table>
            <thead>
              <tr>
                <th>SKU</th>
                <th>Name</th>
                <th>Warehouse</th>
                <th>Quantity</th>
                <th>Unit price</th>
                <th>In catalog</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.sku}>
                  <td>{item.sku}</td>
                  <td>{item.name}</td>
                  <td>{item.warehouse}</td>
                  <td>{item.quantity}</td>
                  <td>{Number(item.unitPrice).toFixed(2)}</td>
                  <td>{item.inCatalog ? 'Yes' : 'No'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  )
}
