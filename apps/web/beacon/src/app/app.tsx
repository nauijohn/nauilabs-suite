import { useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import {
  Activity,
  ArrowDown,
  ArrowDownToLine,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Database,
  LayoutDashboard,
  List,
  RadioTower,
  Search,
  Upload,
  X,
} from 'lucide-react';
import '@fontsource-variable/source-sans-3';
import '../styles.css';
import {
  lateDays,
  orderStatus,
  parseOrders,
  sampleDate,
  sampleOrders,
  shiftDate,
  statuses,
} from './orders';
import type { Order, Status } from './orders';

const dateLabel = new Intl.DateTimeFormat('en-AU', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});
const fullDate = new Intl.DateTimeFormat('en-AU', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});
const formatDate = (date: string) => dateLabel.format(new Date(date));
const count = new Intl.NumberFormat('en-AU');
const pageSize = 8;
type Filter = Status | 'All orders';

function VolumeChart({
  orders,
  asOf,
  selected,
  onSelect,
}: {
  orders: Order[];
  asOf: string;
  selected: string;
  onSelect: (date: string) => void;
}) {
  const lastDay = orders.reduce(
    (latest, order) => (order.placed > latest ? order.placed : latest),
    orders[0].placed,
  );
  const buckets = Array.from({ length: 7 }, (_, index) => ({
    date: shiftDate(lastDay, index - 6),
    total: 0,
    delayed: 0,
  }));
  const byDate = new Map(buckets.map((bucket) => [bucket.date, bucket]));
  for (const order of orders) {
    const bucket = byDate.get(order.placed);
    if (bucket) {
      bucket.total++;
      if (orderStatus(order, asOf) === 'Delayed') bucket.delayed++;
    }
  }
  const interval = Math.max(
    1,
    Math.ceil(Math.max(...buckets.map(({ total }) => total)) / 4),
  );
  const scale = interval * 4;

  return (
    <section className="chart" aria-labelledby="chart-heading">
      <div className="chart-heading">
        <div>
          <h2 id="chart-heading">Order volume</h2>
          <p>
            {formatDate(buckets[0].date)} to {formatDate(lastDay)}
          </p>
        </div>
        <div className="legend">
          <span>
            <i /> Other orders
          </span>
          <span>
            <i /> Delayed
          </span>
        </div>
      </div>
      <div className="plot">
        <div className="gridlines" aria-hidden="true">
          {[4, 3, 2, 1, 0].map((tick) => (
            <div key={tick}>
              <span>{tick * interval}</span>
            </div>
          ))}
        </div>
        <div className="columns">
          {buckets.map(({ date, total, delayed }) => (
            <button
              type="button"
              key={date}
              className="column"
              aria-pressed={date === selected}
              aria-label={
                'Filter orders placed ' +
                formatDate(date) +
                '. ' +
                total +
                ' orders, ' +
                delayed +
                ' delayed'
              }
              onClick={() => onSelect(date)}
            >
              <span className="bar-track" aria-hidden="true">
                <span
                  className="bar"
                  style={{ height: (total / scale) * 100 + '%' }}
                >
                  <span
                    style={{
                      height: (total ? delayed / total : 0) * 100 + '%',
                    }}
                  />
                </span>
                <span className="bar-value">{total}</span>
              </span>
              <span className="bar-date" aria-hidden="true">
                {formatDate(date)}
              </span>
            </button>
          ))}
        </div>
      </div>
      <p className="chart-help">Select a day to filter the orders below.</p>
    </section>
  );
}

export default function App() {
  const [orders, setOrders] = useState(sampleOrders);
  const [source, setSource] = useState('');
  const [asOf, setAsOf] = useState(sampleDate);
  const [filter, setFilter] = useState<Filter>('All orders');
  const [day, setDay] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<Order>();
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const details = useRef<HTMLDialogElement>(null);
  const importer = useRef<HTMLDialogElement>(null);
  const ledger = useRef<HTMLElement>(null);

  const sorted = [...orders].sort(
    (a, b) =>
      b.placed.localeCompare(a.placed) ||
      b.id.localeCompare(a.id, 'en', { numeric: true }),
  );
  const delayed = sorted
    .filter((order) => orderStatus(order, asOf) === 'Delayed')
    .sort((a, b) => a.due.localeCompare(b.due));
  const delivered = orders.filter((order) => order.delivered).length;
  const matching = sorted.filter(
    (order) =>
      (filter === 'All orders' || orderStatus(order, asOf) === filter) &&
      (!day || order.placed === day) &&
      [order.id, order.customer, order.center].some((value) =>
        value.toLowerCase().includes(query.trim().toLowerCase()),
      ),
  );

  function showLedger(nextFilter: Filter, date = '') {
    setFilter(nextFilter);
    setDay(date);
    setQuery('');
    setPage(0);
    ledger.current?.focus({ preventScroll: true });
    ledger.current?.scrollIntoView({ block: 'start' });
  }

  function openOrder(order: Order) {
    setSelected(order);
    details.current?.showModal();
  }

  function loadOrders(next: Order[], filename: string) {
    setOrders(next);
    setSource(filename);
    setAsOf(filename ? new Date().toISOString().slice(0, 10) : sampleDate);
    setMessage(
      filename
        ? 'Imported ' + count.format(next.length) + ' orders.'
        : 'Sample orders restored.',
    );
    setQuery('');
    setFilter('All orders');
    setDay('');
    setPage(0);
    importer.current?.close();
  }

  async function importFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    setError('');
    setLoading(true);
    try {
      if (file.size > 2_000_000)
        throw new Error('Choose a CSV smaller than 2 MB.');
      loadOrders(parseOrders(await file.text()), file.name);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Beacon could not read this CSV.',
      );
    } finally {
      setLoading(false);
    }
  }

  function openImport() {
    setError('');
    importer.current?.showModal();
  }

  return (
    <div className="workspace">
      <aside className="rail" aria-label="Beacon navigation">
        <a className="brand" href="#overview">
          <span className="brand-mark">
            <RadioTower size={20} />
          </span>
          <span>Beacon</span>
        </a>
        <nav>
          <a href="#overview">
            <LayoutDashboard size={17} /> Overview
          </a>
          <a href="#orders">
            <List size={17} /> Orders
          </a>
          <button type="button" onClick={openImport}>
            <Database size={17} /> Data source
          </button>
        </nav>
        <div className="rail-foot">
          <span>NL</span>
          <div>
            <strong>NauiLabs</strong>
            <small>Portfolio demo</small>
          </div>
        </div>
      </aside>
      <main id="overview">
        <header className="topbar">
          <span>
            Operations <ChevronRight size={14} /> <strong>Overview</strong>
          </span>
          <span className="source">
            <i />
            {source ? 'Imported CSV' : 'Sample data'}
          </span>
        </header>
        <div className="content">
          <div className="intro">
            <div>
              <h1>Order health</h1>
              <p>Track fulfillment and see which orders need attention.</p>
            </div>
            <div className="actions">
              <span className="as-of">
                <CalendarDays size={16} /> As of{' '}
                {fullDate.format(new Date(asOf))}
              </span>
              <button type="button" className="primary" onClick={openImport}>
                <Upload size={16} /> Import CSV
              </button>
            </div>
          </div>

          <output className={message ? 'notice' : 'sr-only'}>{message}</output>

          <section aria-label="Order totals" className="metrics">
            <button type="button" onClick={() => showLedger('All orders')}>
              <span>
                Total orders <ArrowUpRight size={15} />
              </span>
              <strong>{count.format(orders.length)}</strong>
            </button>
            <button type="button" onClick={() => showLedger('Delivered')}>
              <span>
                Delivered <ArrowUpRight size={15} />
              </span>
              <strong>{count.format(delivered)}</strong>
            </button>
            <button type="button" onClick={() => showLedger('In transit')}>
              <span>
                In transit <ArrowUpRight size={15} />
              </span>
              <strong>
                {count.format(orders.length - delivered - delayed.length)}
              </strong>
            </button>
            <button
              type="button"
              className="delay-metric"
              onClick={() => showLedger('Delayed')}
            >
              <span>
                <i /> Delayed <ArrowUpRight size={15} />
              </span>
              <strong>{count.format(delayed.length)}</strong>
            </button>
          </section>

          <div className="report-grid">
            <VolumeChart
              orders={orders}
              asOf={asOf}
              selected={day}
              onSelect={(date) =>
                showLedger('All orders', date === day ? '' : date)
              }
            />
            <section className="queue" aria-labelledby="queue-heading">
              <div className="queue-heading">
                <span className="queue-icon">
                  <CircleAlert size={19} />
                </span>
                <div>
                  <h2 id="queue-heading">Delay queue</h2>
                  <p>Most overdue first</p>
                </div>
              </div>
              {delayed.length ? (
                <ul>
                  {delayed.slice(0, 3).map((order) => (
                    <li key={order.id}>
                      <button type="button" onClick={() => openOrder(order)}>
                        <span>
                          <strong>{order.customer}</strong>
                          <small>
                            {order.id} · {order.center}
                          </small>
                        </span>
                        <span className="late">
                          {lateDays(order, asOf)}d late
                        </span>
                        <ChevronRight size={15} />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="queue-empty">There are no overdue open orders.</p>
              )}
              <button
                type="button"
                className="queue-action"
                onClick={() => showLedger('Delayed')}
              >
                View delayed orders <ArrowRight size={16} />
              </button>
            </section>
          </div>

          <section
            className="ledger"
            id="orders"
            ref={ledger}
            tabIndex={-1}
            aria-labelledby="orders-heading"
          >
            <div className="ledger-heading">
              <div>
                <h2 id="orders-heading">Orders</h2>
                <p aria-live="polite">
                  {count.format(matching.length)}{' '}
                  {matching.length === 1 ? 'record' : 'records'}
                </p>
              </div>
              <label className="search">
                <Search size={17} />
                <span className="sr-only">Search orders</span>
                <input
                  placeholder="Search orders"
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setPage(0);
                  }}
                />
              </label>
            </div>
            <div className="filters" aria-label="Filter by status">
              {(['All orders', ...statuses] as const).map((item) => (
                <button
                  type="button"
                  key={item}
                  aria-pressed={filter === item}
                  onClick={() => {
                    setFilter(item);
                    setPage(0);
                  }}
                >
                  {item}
                </button>
              ))}
              {day && (
                <button
                  className="day-filter"
                  type="button"
                  aria-label={'Clear date filter, ' + formatDate(day)}
                  onClick={() => {
                    setDay('');
                    setPage(0);
                  }}
                >
                  {formatDate(day)} <X size={13} />
                </button>
              )}
            </div>
            <section className="table-scroll" aria-label="Order records table">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Order</th>
                    <th scope="col">Customer</th>
                    <th scope="col">Fulfillment center</th>
                    <th scope="col" aria-sort="descending">
                      <span>
                        Placed <ArrowDown size={13} />
                      </span>
                    </th>
                    <th scope="col">Due date</th>
                    <th scope="col">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {matching
                    .slice(page * pageSize, (page + 1) * pageSize)
                    .map((order) => (
                      <tr key={order.id}>
                        <td>
                          <button
                            type="button"
                            className="order-link"
                            onClick={() => openOrder(order)}
                          >
                            {order.id} <ArrowUpRight size={13} />
                          </button>
                        </td>
                        <td>{order.customer}</td>
                        <td>{order.center}</td>
                        <td>{formatDate(order.placed)}</td>
                        <td>{formatDate(order.due)}</td>
                        <td>
                          <StatusLabel order={order} asOf={asOf} />
                        </td>
                      </tr>
                    ))}
                  {!matching.length && (
                    <tr>
                      <td colSpan={6} className="empty">
                        No matching orders.{' '}
                        <button
                          type="button"
                          onClick={() => showLedger('All orders')}
                        >
                          Clear filters
                        </button>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </section>
            {matching.length > 0 && (
              <div className="pagination">
                <span>
                  {count.format(page * pageSize + 1)}–
                  {count.format(
                    Math.min((page + 1) * pageSize, matching.length),
                  )}{' '}
                  of {count.format(matching.length)}
                </span>
                <div>
                  <button
                    type="button"
                    aria-label="Previous page"
                    disabled={!page}
                    onClick={() => setPage(page - 1)}
                  >
                    <ChevronLeft size={17} />
                  </button>
                  <button
                    type="button"
                    aria-label="Next page"
                    disabled={(page + 1) * pageSize >= matching.length}
                    onClick={() => setPage(page + 1)}
                  >
                    <ChevronRight size={17} />
                  </button>
                </div>
              </div>
            )}
          </section>
          <footer>
            <Activity size={15} /> Beacon by NauiLabs
          </footer>
        </div>
      </main>

      <dialog
        ref={details}
        className="details"
        aria-labelledby="details-heading"
      >
        <div className="dialog-title">
          <div>
            <h2 id="details-heading">{selected?.id}</h2>
            <p>{selected?.customer}</p>
          </div>
          <form method="dialog">
            <button
              type="submit"
              className="icon-button"
              aria-label="Close order details"
            >
              <X size={20} />
            </button>
          </form>
        </div>
        {selected && (
          <>
            <div className="detail-status">
              <StatusLabel order={selected} asOf={asOf} />
              {lateDays(selected, asOf) > 0 && (
                <span>
                  {lateDays(selected, asOf)} days overdue
                  {selected.delivered ? ' at delivery' : ''}
                </span>
              )}
            </div>
            <dl>
              <div>
                <dt>Fulfillment center</dt>
                <dd>{selected.center}</dd>
              </div>
              <div>
                <dt>Order placed</dt>
                <dd>{fullDate.format(new Date(selected.placed))}</dd>
              </div>
              <div>
                <dt>Due date</dt>
                <dd>{fullDate.format(new Date(selected.due))}</dd>
              </div>
              <div>
                <dt>Delivered</dt>
                <dd>
                  {selected.delivered
                    ? fullDate.format(new Date(selected.delivered))
                    : 'Awaiting delivery'}
                </dd>
              </div>
            </dl>
          </>
        )}
      </dialog>

      <dialog
        ref={importer}
        className="importer"
        aria-labelledby="import-heading"
      >
        <div className="dialog-title">
          <div>
            <h2 id="import-heading">Import orders</h2>
            <p>Load a CSV to update this dashboard in your browser.</p>
          </div>
          <form method="dialog">
            <button
              type="submit"
              className="icon-button"
              disabled={loading}
              aria-label="Close import"
            >
              <X size={20} />
            </button>
          </form>
        </div>
        <p className="import-source">
          Current source <strong>{source || 'Sample orders'}</strong>
        </p>
        <label className="file-label">
          <span>{loading ? 'Reading CSV…' : 'Choose CSV file'}</span>
          <input
            type="file"
            accept=".csv,text/csv"
            disabled={loading}
            onChange={importFile}
          />
        </label>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <div className="import-actions">
          <a href={import.meta.env.BASE_URL + 'orders-template.csv'} download>
            <ArrowDownToLine size={16} /> Download CSV template
          </a>
          {source && (
            <button
              type="button"
              disabled={loading}
              onClick={() => loadOrders(sampleOrders, '')}
            >
              Restore sample data
            </button>
          )}
        </div>
      </dialog>
    </div>
  );
}

function StatusLabel({ order, asOf }: { order: Order; asOf: string }) {
  const status = orderStatus(order, asOf);
  return (
    <span className="status" data-status={status}>
      <i /> {status}
    </span>
  );
}
