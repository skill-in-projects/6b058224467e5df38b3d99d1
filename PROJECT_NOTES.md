# Harbor Street Clinic - project notes

## What the app is for
Online booking for a small clinic. Patients book a visit without an account and manage it with a private link.
Staff use a front desk day view. Times are shown in the clinic's time zone (Asia/Jerusalem); the week runs Sunday to Thursday.

## Screens (HashRouter)
- `/` Home: heading "Book a visit at ...", the line "Hello 30-2" under it (bold, dark: the user chose this), then
  "Not sure which treatment you need?" (search by meaning: a short answer plus the 3 closest treatments it was written from;
  falls back to word matching with a note when smart search is paused), then service cards.
- `/book/:serviceId` Book: practitioner, day, time, patient details. Under the notes box an "Add an emoji" button
  opens a row of emoji buttons that insert into the note (the user asked for "smiley buttons"; placement was assumed).
- `/booked` Confirmation with the manage link (shown once).
- `/manage/:token` Move or cancel a visit.
- `/pharmacies` Pharmacies nearby (heading "Pharmacies nearby"): name, address and distance from the clinic, nearest first,
  with "Last updated" time. Public. Linked from the Booked screen. "Update the list" asks Google Places once (pharmacy search
  within 2 km of the clinic) and replaces the saved list in one transaction; permanently closed or unnamed/unlocated results are
  skipped; pharmacies Google no longer lists are removed. If Google is paused or fails, the last saved list stays on screen.
  Table `nearby_pharmacies` (one row per Google place id). The clinic's location (Clinic: Latitude, Longitude in the
  settings file) is a SAMPLE point in central Tel Aviv until the real address is given.
- `/help` Help page editor (practice, RAG step 2, chunking): one made-up Refunds page (public/practice text, saved once into
  `help_pages`). "Save and cut" cuts the text into pieces (`help_chunks`: one row per piece, vector 768) and shows them;
  the way to cut is a setting (only "One piece per paragraph" so far; the user is choosing the others). "Test a question"
  finds the single closest saved piece; word matching when smart search is paused. Vectors are made on save and on the
  first test after a save, never on page load.
- `/staff` Front desk day view. Needs the staff key (X-Staff-Key header vs the CLINIC_STAFF_KEY variable).
  The variable is not set in this workspace, so this page answers "The staff key is not set up on the server yet".
- `/jobs` Background jobs (heading "Background jobs"): the 50 newest jobs with kind, status, attempts, next try and last error. Open without the
  staff key and shows no patient details (the Appdome-style job tip, step 1; the user chose: failed jobs show only as failed with their error, no retry button).
  Shows Running, or Stuck when a job's claim ran past 2 minutes; the page refreshes itself every 2 seconds while a job is running or stuck.
  A job cut off counts its attempt; cut off on its 5th try it is failed. "Run a test job that gets stuck" starts one test job
  (kind test, no booking) that runs 20 seconds, then is taken back; one at a time, finished test jobs are removed when the next starts.
  Kinds: booking confirmation, cancellation note, test (step 3; the user chose: a cancellation note for every cancel, by the patient or the front desk).
- `/import-check` Old system import check (heading "Old system import check"): paste a visit list (comma-separated text, column
  names on the first line: patient, phone, date, time, service) and see each row as Ready or Refused with a reason. Made-up
  sample rows are filled in. Nothing is saved yet. Open to anyone for now because it saves nothing; who may upload the real
  file is still undecided. Times with no time zone are read on the clinic's clock (Asia/Jerusalem). A time that does not exist
  on a clock-change day, or happens twice on it, is refused with a reason so the desk can check it (the user chose this).
  Duplicates (the same visit in two uploads) are not handled yet.
- `/supplier-stock` Supplier stock import (heading "Supplier stock import"; data pipelines step 1, practice data). Upload or paste a
  supplier stock CSV (columns sku, name, qty, unit_price, currency). Every row lands in `supplier_stock_staging` with status
  loaded or kept_aside and a reason. Loaded rows update `inventory_items` by SKU (exact match, so "nw-1005" is a new item).
  Kept aside list shows the newest import's rows. Plain type checks only so far: the user decides which problems refuse a row,
  load it with a warning, or stop the whole file. Practice inventory (10 rows) is saved once when `inventory_items` is empty.
- `/service-map` Service map (heading "Service map"; microservices step 1, practice data). Three boxes: Orders (owns the order
  list), Inventory (owns the stock counts), Payments (owns the payments). An order form (customer, item, quantity) and
  "Replay the practice orders" (starts over, then sends the 5 practice orders in batches; O-104 and O-105 are sent together, so
  both stock checks run before either is saved). Each order shows its trace: each service called, in order, with the stock
  count after. Tables `sm_stock_items`, `sm_orders`, `sm_payments`, `sm_trace`. First version: Inventory takes the stock
  reservation (the default, not yet decided); the user is asked whether Inventory or Orders should own reservations.
  No lock on stock, so the two last-unit orders can both be saved (stock goes to -1); the user decides how to stop it.
- `/checkout` Checkout (heading "Checkout"; message queues step 1, Order Relay, practice data). Order Relay is a made-up shop.
  "Replay the practice orders" (8 orders: Blue Mug, Oak Tray, Linen Apron) and an order form. Every step runs inside the
  checkout request, so "Customer waited" adds up the practice timings (reserve stock 0.2 s, charge, confirmation, warehouse).
  The test payment provider is labelled as a test; no real card is charged; nothing really waits. Tables `oq_stock`,
  `oq_orders`. The user decides which steps wait in the queue (not yet decided).
- `/queue` Queue (heading "Queue"): the jobs (waiting, running, done, failed) and each order's customer wait. Table `oq_jobs`,
  read by a background worker (`OrderQueueWorker`) that claims one waiting job at a time with FOR UPDATE SKIP LOCKED. Empty
  until a step is moved to the queue.
- `/minutes` Minutes dashboard: booked minutes for one week (Sunday start), with week arrows. Tiles (booked minutes,
  visits, average visit, busiest day), columns per day, bars per practitioner and per service, and a table view
  ("Show as a table") with a small bar chart of minutes per day under the table (the user asked for it there).
  At the bottom, "Vaccination visits per day": a line graph of Vaccination visits for the week with its table open
  under it (the user asked to "add a linear graph to the vaccination table"; no such table existed, so both were added
  here as an assumption).
  Open without the staff key because it shows totals only (no patient details). Linked from the header.
  At the bottom, "Ask about bookings" (practice data only, for the Job tip "Semantic layer for Text2SQL", Team8 task):
  loads the made-up visits (public/practice/visits.csv) into table `practice_visits`, then Gemini writes one SELECT for a
  typed or listed question (questions in public/practice/questions.csv); it runs read-only, max 100 rows, and the page shows
  the rows and the query. "Start over" empties only `practice_visits`. Easy version: no rules for "visits", "next week" or
  cancelled rows yet (the user decides these).

- `/upload` Upload (heading "Upload"; data pipelines step 1, Validation at the door, practice data). Drop or paste a supplier CSV
  (sku, name, warehouse, quantity, unit_price). Each row lands in `stock_staging`. Plain checks: sku filled in, quantity a whole
  number (optional minus), unit_price a plain number (digits, optional dot). Passing rows upsert `stock_inventory` by SKU (a SKU not in
  the catalog is added as a new item, not warned about yet). Failing rows go to `stock_rejects` with a reason. Shows loaded and
  rejected counts and the rejected rows. The user has not decided yet which problems reject, warn or pass (negative quantity, zero
  price, not in catalog, a comma in a number). Catalog `stock_catalog` and the first inventory are practice data, saved once.
- `/shop-stock` Shop stock (heading "Shop stock"): the items with warehouse, quantity, unit price, "In catalog" and the counts
  (items, units, stock value). Linked from Upload. Old `/supplier-stock` page is a separate earlier practice and is unchanged.

## API
- `GET /api/clinic`, `/api/services`, `/api/practitioners?serviceId`
- `GET /api/availability/days`, `GET /api/availability`
- `POST /api/appointments`, `GET /api/appointments/manage/{token}`, `POST .../cancel`, `POST .../reschedule`
- `GET /api/staff/day?date`, `POST /api/staff/appointments/{id}/status`, `POST|DELETE /api/staff/time-off` (staff key)
- `GET /api/jobs` (public; 50 newest jobs with kind, job columns only), `POST /api/jobs/test-stuck` (starts the test job)
- `GET /api/stats/minutes?from=yyyy-mm-dd&days=7` (public, totals only; cancelled visits add no minutes;
  `serviceDays` holds each service's own minutes and visits per day, used by the Vaccination line graph)
- `GET /api/treatments/search?question=` (public; 3 closest treatments by meaning + a short answer written from them;
  `mode` "words" when Google is paused or unavailable). Table `service_chunks`: one vector per treatment (pgvector, 768).
- `GET /api/pharmacies` (public; saved list, nearest first, reads the database only), `POST /api/pharmacies/refresh` (asks Google once, uses credits)
- `POST /api/import/check` (public; body `{ "csv": "..." }`; checks each row of an old-system visit list, saves nothing;
  returns row, patient, date, time, service, result "Ready" or "Refused", reason)
- `POST /api/practice/bookings/load` (body `{ "visits": [...] }`, replaces the practice visits), `POST .../clear`,
  `POST .../ask` (body `{ "question" }`; returns status answered / unclear / failed / paused, with columns, rows and the sql)
- `GET /api/help/page` (practice help page with its pieces), `PUT /api/help/page` (body `{ body, cutMode }`; saves and cuts),
  `GET /api/help/search?question=` (best single piece; mode "meaning" or "words")
- `GET /api/supplier-stock/state` (public; inventory items and rows kept aside by the newest import), `POST /api/supplier-stock/import`
  (public; body `{ "csv": "..." }`; returns `loaded` and `keptAside` counts; bad header or empty file is a bad_header error)
- `GET /api/service-map/state` (public; stock counts, orders with their trace), `POST /api/service-map/replay` (starts over, sends the
  practice orders), `POST /api/service-map/orders` (body `{ customer, sku, quantity }`; places one order)
- `GET /api/order-queue/state` (public; stock, orders with customer wait, newest 50 jobs), `POST /api/order-queue/replay`
  (starts over, places the 8 practice orders), `POST /api/order-queue/orders` (body `{ sku, quantity }`; places one order)
- `GET /api/shop-stock/state` (public; inventory with "in catalog" per SKU, and the newest upload's loaded/rejected counts and rejected rows),
  `POST /api/shop-stock/upload` (public; body `{ "csv": "..." }`; header must be sku,name,warehouse,quantity,unit_price)
- `GET /health` (app is running), `GET /ready` (database answers `SELECT 1` within 2 seconds; 503 `not_ready` otherwise; both answers include `databaseMs` and `checkedAt`)

## Decisions and conventions
- Browser tab title comes from the app name in Settings, not from the page.
- "Minutes" was read as booked visit minutes (the user asked for "a visual dashboard to the minutes").
- "Treatments" in the search are the services in the database. Vectors are made when a treatment's name or description
  changes, or on the first search after that, never on page load.
- Booking confirmations: each booking writes a job in the same transaction; a background worker claims jobs one at a
  time (SKIP LOCKED, 5 attempts, waits doubling from 30 s; then status failed, kept with its error) and saves a confirmation row keyed by the job id. No emails are sent; no screen shows
  them yet. Decided by the user (no RabbitMQ, PostgreSQL only).
- Security: browsers may call the API only from localhost, the published site and the platform's app addresses; booking
  allows 5 requests per visitor per 10 minutes (then a "wait 10 minutes" message on the Book page). Chosen by the
  assistant on the user's "do it, whatever you think is best". These numbers and the website list live in the app's
  settings file (sections Booking and AllowedWebsites), together with the clinic rules. Secrets stay out of it.
- Appdome tip, step 1 (meaning search): the user chose to keep the treatment vectors in their own table (service_chunks),
  not as a column on the services table.
- Charts are plain HTML/CSS (no chart library), one colour (brand teal) because there is one series.
- Database over its monthly limit: DatabaseRestingMiddleware answers 503 `database_resting`; api.js fires an event
  and App shows the full-page "This app is resting and will be back soon." message.
