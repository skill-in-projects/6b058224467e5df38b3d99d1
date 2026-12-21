import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api.js'

const STATUS_TEXT = { waiting: 'Waiting', running: 'Running', done: 'Done', failed: 'Failed' }

/** The Queue screen for Order Relay (practice data): every job with its status, and how long each customer waited. */
export default function Queue() {
  const [state, setState] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    api.orderQueueState().then(setState).catch(setError)
  }, [])

  return (
    <div className="page">
      <h1>Queue</h1>
      <p className="muted">
        Every job behind an order, and its status: waiting, running, done or failed. The customer&apos;s wait is shown for each order.
      </p>
      <p className="small muted">
        Orders are placed on the <Link to="/checkout">Checkout</Link> page. Nothing is in the queue yet: every step still runs at checkout.
      </p>

      {error && <p className="error">{error.message}</p>}

      {state && (
        <>
          <h2>Jobs</h2>
          {state.jobs.length === 0 ? (
            <p className="muted">No jobs yet.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Job</th>
                  <th>Order</th>
                  <th>Step</th>
                  <th>Status</th>
                  <th>Tries</th>
                  <th>Last error</th>
                </tr>
              </thead>
              <tbody>
                {state.jobs.map((job) => (
                  <tr key={job.id}>
                    <td>{job.id}</td>
                    <td>{job.orderId}</td>
                    <td>{job.kind}</td>
                    <td>{STATUS_TEXT[job.status] ?? job.status}</td>
                    <td>{job.attempts}</td>
                    <td>{job.lastError ?? ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <h2>How long each customer waited</h2>
          {state.orders.length === 0 ? (
            <p className="muted">No orders yet.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Item</th>
                  <th>Result</th>
                  <th>Customer waited</th>
                </tr>
              </thead>
              <tbody>
                {state.orders.map((order) => (
                  <tr key={order.orderId}>
                    <td>{order.orderId}</td>
                    <td>{order.name}</td>
                    <td>{order.message}</td>
                    <td>{order.waitSeconds} s</td>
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
