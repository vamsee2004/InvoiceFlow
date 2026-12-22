import { useState } from 'react';
import { Icon, Header, Badge, Empty, Field, Csrf, Modal, DeleteButton, IconLink, money, date } from './ui.jsx';

const Search = ({ value, onChange, label }) => (
  <input className="search" type="search" placeholder={label} aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} />
);
const matches = (q, ...values) => values.join(' ').toLowerCase().includes(q.trim().toLowerCase());

const NewInvoice = ({ urls }) => (
  <a className="btn primary" href={urls.createInvoice}><Icon name="plus" />New invoice</a>
);

function InvoiceTable({ rows, currency, full }) {
  return (
    <div className="scroll">
      <table>
        <thead><tr>
          <th>Invoice</th><th>Client</th>{full && <th>Date</th>}<th>Due</th>
          <th className="num">Amount</th><th>Status</th><th><span className="sr">Actions</span></th>
        </tr></thead>
        <tbody>
          {rows.map((i) => (
            <tr key={i.id}>
              <td><a href={i.urls.view}><strong>{i.number}</strong></a></td>
              <td>{i.client}</td>
              {full && <td>{date(i.date)}</td>}
              <td>{date(i.due)}</td>
              <td className="num">{money(currency, i.total)}</td>
              <td><Badge status={i.status} /></td>
              <td>
                <div className="row-actions">
                  <IconLink href={i.urls.view} icon="eye" label="View" />
                  <IconLink href={i.urls.pdf} icon="download" label="Download PDF" />
                  {full && (
                    <>
                      {['pending', 'overdue'].includes(i.status) && <IconLink href={i.urls.remind} icon="mail" label="Send reminder" />}
                      <IconLink href={i.urls.pay} icon="card" label="Record payment" />
                      <DeleteButton action={i.urls.remove} message="Delete this invoice?" label="Delete" />
                    </>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Dashboard({ totals, recent, overdue, shell }) {
  const { currency, username } = shell.user;
  const rate = totals.invoiced > 0 ? Math.min(100, Math.round((totals.paid / totals.invoiced) * 100)) : 0;
  const stats = [
    ['Total invoiced', totals.invoiced, 'blue', 'invoice'],
    ['Collected', totals.paid, 'green', 'check'],
    ['Pending', totals.pending, 'amber', 'card'],
    ['Expenses', totals.expenses, 'red', 'expense'],
  ];
  return (
    <>
      <Header title={`Hello, ${username}`} sub="Here is where your money stands."><NewInvoice urls={shell.urls} /></Header>
      <section className="grid four">
        {stats.map(([label, value, tone, icon]) => (
          <div className="card stat" key={label}>
            <span className={`tile ${tone}`}><Icon name={icon} /></span>
            <span className="muted">{label}</span>
            <strong>{money(currency, value)}</strong>
          </div>
        ))}
      </section>
      <div className="card pad">
        <div className="split"><strong>Collection rate</strong><span>{rate}%</span></div>
        <div className="meter" role="meter" aria-label="Collection rate" aria-valuenow={rate} aria-valuemin="0" aria-valuemax="100">
          <span style={{ width: `${rate}%` }} />
        </div>
      </div>
      <div className="grid main-side">
        <section className="card">
          <div className="card-head"><h2>Recent invoices</h2><a href={shell.urls.invoices}>View all</a></div>
          {recent.length ? <InvoiceTable rows={recent} currency={currency} />
            : <Empty icon="invoice" title="No invoices yet">Create your first invoice to see it here.</Empty>}
        </section>
        <section className="card">
          <div className="card-head"><h2>Overdue</h2><span className="count">{overdue.length}</span></div>
          {overdue.length ? (
            <ul className="list">
              {overdue.map((i) => (
                <li key={i.id}>
                  <a href={i.urls.view}><strong>{i.number}</strong><small>{i.client} · due {date(i.due)}</small></a>
                  <b>{money(currency, i.total)}</b>
                </li>
              ))}
            </ul>
          ) : <Empty icon="check" title="All clear">No overdue invoices.</Empty>}
        </section>
      </div>
    </>
  );
}

export function Invoices({ invoices, shell }) {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const rows = invoices.filter((i) => (status === 'all' || i.status === status) && matches(q, i.number, i.client));
  return (
    <>
      <Header title="Invoices" sub={`${invoices.length} in total`}><NewInvoice urls={shell.urls} /></Header>
      <section className="card">
        <div className="toolbar">
          <div className="tabs">
            {['all', 'pending', 'overdue', 'paid'].map((s) => (
              <button key={s} className={status === s ? 'active' : ''} aria-pressed={status === s} onClick={() => setStatus(s)}>{s}</button>
            ))}
          </div>
          <Search value={q} onChange={setQ} label="Search number or client" />
        </div>
        {rows.length ? <InvoiceTable rows={rows} currency={shell.user.currency} full />
          : <Empty icon="invoice" title={invoices.length ? 'No matches' : 'No invoices yet'}>
              {invoices.length ? 'Try a different search or filter.' : 'Create your first invoice.'}
            </Empty>}
      </section>
    </>
  );
}

export function Clients({ clients, form }) {
  const [open, setOpen] = useState(Object.values(form.fields).some((f) => f.errors.length));
  const [q, setQ] = useState('');
  const rows = clients.filter((c) => matches(q, c.name, c.email, c.phone));
  const f = form.fields;
  return (
    <>
      <Header title="Clients" sub={`${clients.length} in total`}>
        <button className="btn primary" onClick={() => setOpen(true)}><Icon name="plus" />Add client</button>
      </Header>
      <section className="card">
        <div className="toolbar"><Search value={q} onChange={setQ} label="Search clients" /></div>
        {rows.length ? (
          <div className="scroll"><table>
            <thead><tr><th>Name</th><th>Phone</th><th>GST number</th><th className="num">Invoices</th><th><span className="sr">Actions</span></th></tr></thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id}>
                  <td><div className="person"><span className="avatar">{c.name.slice(0, 1).toUpperCase()}</span><span><strong>{c.name}</strong><small>{c.email || 'No email'}</small></span></div></td>
                  <td>{c.phone || '-'}</td>
                  <td>{c.gst || '-'}</td>
                  <td className="num">{c.count}</td>
                  <td><div className="row-actions">
                    {c.invoiceUrl && <IconLink href={c.invoiceUrl} icon="invoice" label="Open invoice" />}
                    <DeleteButton action={c.deleteUrl} message="Are you sure you want to delete this client? Their invoices will be deleted too." label="Delete" />
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table></div>
        ) : <Empty icon="clients" title={clients.length ? 'No matches' : 'No clients yet'}>Add a client to start invoicing.</Empty>}
      </section>
      <Modal open={open} onClose={() => setOpen(false)} title="Add new client">
        <form method="POST" className="fields">
          <Csrf token={form.csrf} />
          <Field wide field={f.name} />
          <Field field={f.email} type="email" />
          <Field field={f.phone} />
          <Field wide field={f.address} />
          <Field wide field={f.gst_number} label="GST number (optional)" />
          <button className="btn primary wide">Save client</button>
        </form>
      </Modal>
    </>
  );
}

export function Expenses({ expenses, total, form, shell }) {
  const [open, setOpen] = useState(Object.values(form.fields).some((f) => f.errors.length));
  const { currency } = shell.user;
  const f = form.fields;
  const labels = Object.fromEntries(f.category.choices);
  const byCategory = Object.entries(expenses.reduce((acc, e) => ({ ...acc, [e.category]: (acc[e.category] || 0) + e.amount }), {}))
    .sort((a, b) => b[1] - a[1]);
  return (
    <>
      <Header title="Expenses" sub="Track what the business spends.">
        <button className="btn primary" onClick={() => setOpen(true)}><Icon name="plus" />Add expense</button>
      </Header>
      <div className="grid side-main">
        <section className="card pad">
          <span className="muted">Total expenses</span>
          <strong className="big">{money(currency, total)}</strong>
          {byCategory.map(([key, value]) => (
            <div key={key}>
              <div className="split"><span>{labels[key] || key}</span><span>{money(currency, value)}</span></div>
              <div className="meter thin"><span style={{ width: `${total > 0 ? (value / total) * 100 : 0}%` }} /></div>
            </div>
          ))}
        </section>
        <section className="card">
          {expenses.length ? (
            <div className="scroll"><table>
              <thead><tr><th>Title</th><th>Category</th><th>Date</th><th className="num">Amount</th></tr></thead>
              <tbody>
                {expenses.map((e) => (
                  <tr key={e.id}>
                    <td><strong>{e.title}</strong>{e.notes && <small>{e.notes}</small>}</td>
                    <td><span className="badge neutral">{labels[e.category] || e.category}</span></td>
                    <td>{date(e.date)}</td>
                    <td className="num">{money(currency, e.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          ) : <Empty icon="expense" title="No expenses recorded">Add one to start tracking.</Empty>}
        </section>
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title="Add new expense">
        <form method="POST" className="fields">
          <Csrf token={form.csrf} />
          <Field wide field={f.title} placeholder="e.g. Domain renewal" />
          <Field field={f.amount} min="0.01" />
          <Field field={f.expense_date} label="Date" />
          <Field wide field={f.category} />
          <Field wide field={f.notes} />
          <button className="btn primary wide">Add expense</button>
        </form>
      </Modal>
    </>
  );
}
