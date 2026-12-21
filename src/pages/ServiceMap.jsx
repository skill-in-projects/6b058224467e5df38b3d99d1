import { useEffect, useState } from 'react'
import { api } from '../api.js'

const SERVICES = [
  { name: 'Orders', owns: 'The order list', text: 'Receives each order and saves it once the stock is checked.' },
  { name: 'Inventory', owns: 'The stock counts', text: 'Checks the stock and takes the ordered quantity from it.' },
  { name: 'Payments', owns: 'The payments', text: 'Approves the payment for each order that is saved.' },
]

/** Three services that each keep their own data. An order calls them one after another and shows each call. */
export default function ServiceMap() {
  const [state, setState] = useState(null)
  const [customer, setCustomer] = useState('')
  const [sku, setSku] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api.serviceMapState().then(setState).catch(setError)
  }, [])

  async function run(action) {
    setBusy(true)
    setError(null)
    try {
      setState(await action())
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  function placeOrder(event) {
    event.preventDefault()
    run(async () => {
      const next = await api.placeServiceMapOrder({ customer, sku: sku || state?.stock[0]?.sku, quantity: Number(quantity) })
      setCustomer('')
      return next
    })
  }

  return (
    <div className="page">
      <h1>Service map</h1>
      <p className="muted">
        One order goes through three separate services. Each service keeps only its own data. Below each order you can see every
        call it made, in order, and the stock count after it.
      </p>

      <div className="service-boxes">
        {SERVICES.map((service) => (
          <div className="service-box" key={service.name}>
            <h2>{service.name}</h2>
            <p>Owns: {service.owns}</p>
            <p>{service.text}</p>
          </div>
        ))}
      </div>
      <p className="small muted">
        Stock reservations are taken by Inventory for now. Deciding which service should own them is the next choice.
      </p>

      <button type="button" className="primary" onClick={() => run(() => api.replayServiceMap())} disabled={busy}>
        {busy ? 'Working…' : 'Replay the practice orders'}
      </button>
      <p className="small muted">Replay starts over: it clears the orders and resets the stock first.</p>

      <h2>Place an order</h2>
      {state && (
        <form className="service-map-form" onSubmit={placeOrder}>
          <label>
            <span>Customer</span>
            <input value={customer} onChange={(e) => setCustomer(e.target.value)} maxLength={80} required />
          </label>
          <label>
            <span>Item</span>
            <select value={sku || state.stock[0]?.sku || ''} onChange={(e) => setSku(e.target.value)}>
              {state.stock.map((item) => (
                <option key={item.sku} value={item.sku}>
                  {item.name} ({item.sku})
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Quantity</span>
            <input type="number" min={1} max={1000} value={quantity} onChange={(e) => setQuantity(e.target.value)} />
          </label>
          <button type="submit" className="primary" disabled={busy}>Place order</button>
        </form>
      )}

      {error && <p className="error">{error.message}</p>}

      {state && (
        <>
          <h2>Orders</h2>
          {state.orders.length === 0 ? (
            <p className="muted">No orders yet. Press &quot;Replay the practice orders&quot; or place one above.</p>
          ) : (
            state.orders.map((order) => (
              <div className="service-box" key={order.orderId} style={{ marginBottom: '1rem' }}>
                <h3>
                  {order.orderId}: {order.quantity} x {order.sku} for {order.customer}{' '}
                  <span className={order.status === 'saved' ? 'success' : 'error'}>
                    {order.status === 'saved' ? 'Saved' : 'Refused'}
                  </span>
                </h3>
                <ol className="trace">
                  {order.trace.map((step, index) => (
                    <li key={index}>
                      <strong>{step.service}:</strong> {step.action}. {step.detail}
                      {step.stockAfter !== null && step.stockAfter !== undefined && <> (stock now {step.stockAfter})</>}
                    </li>
                  ))}
                </ol>
              </div>
            ))
          )}

          <h2>Stock counts</h2>
          <table>
            <thead>
              <tr>
                <th>SKU</th>
                <th>Name</th>
                <th>In stock</th>
              </tr>
            </thead>
            <tbody>
              {state.stock.map((item) => (
                <tr key={item.sku}>
                  <td>{item.sku}</td>
                  <td>{item.name}</td>
                  <td>{item.onHand}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  )
}
