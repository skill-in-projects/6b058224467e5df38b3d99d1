import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api.js'

/** Order Relay checkout (practice data). Every step of an order runs before the customer sees the result. */
export default function Checkout() {
  const [state, setState] = useState(null)
  const [sku, setSku] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api.orderQueueState().then(setState).catch(setError)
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
    run(() => api.placeOrderQueueOrder({ sku: sku || state?.stock[0]?.sku, quantity: Number(quantity) }))
  }

  return (
    <div className="page">
      <h1>Checkout</h1>
      <p className="muted">
        Order Relay, a small shop. Each order reserves the stock, charges the card, sends the confirmation and notifies the
        warehouse, all before the customer sees the result.
      </p>
      <p className="small muted">
        Test payment provider: a test only. No real card is charged; its answers and delays come from the practice data.
      </p>

      <button type="button" className="primary" onClick={() => run(() => api.replayOrderQueue())} disabled={busy}>
        {busy ? 'Working…' : 'Replay the practice orders'}
      </button>
      <p className="small muted">Replay starts over: it clears the orders and resets the stock first.</p>

      <h2>Place an order</h2>
      {state && (
        <form className="service-map-form" onSubmit={placeOrder}>
          <label>
            <span>Item</span>
            <select value={sku || state.stock[0]?.sku || ''} onChange={(e) => setSku(e.target.value)}>
              {state.stock.map((item) => (
                <option key={item.sku} value={item.sku}>
                  {item.name} ({item.onHand} in stock)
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
            <table>
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Item</th>
                  <th>Quantity</th>
                  <th>Result</th>
                  <th>Customer waited</th>
                </tr>
              </thead>
              <tbody>
                {state.orders.map((order) => (
                  <tr key={order.orderId}>
                    <td>{order.orderId}</td>
                    <td>{order.name}</td>
                    <td>{order.quantity}</td>
                    <td className={order.status === 'placed' ? 'success' : 'error'}>{order.message}</td>
                    <td>{order.waitSeconds} s</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <p className="small muted">
            Waiting times are the practice timings added up, so the page answers at once. The <Link to="/queue">Queue</Link> page
            lists the jobs.
          </p>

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
