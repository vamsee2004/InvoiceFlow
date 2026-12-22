import { useRef, useState } from 'react';
import { Icon, Header, Badge, Field, Csrf, money, date } from './ui.jsx';

export function CreateInvoice({ form, items, shell }) {
  const { currency } = shell.user;
  const nextKey = useRef(0);
  const blank = (item = {}) => ({ key: nextKey.current++, description: '', quantity: '1', rate: '', ...item });
  const [rows, setRows] = useState(() => (items.length ? items.map(blank) : [blank()]));
  const [tax, setTax] = useState(form.fields.tax_rate.value || '18');
  const set = (key, name, value) => setRows((all) => all.map((r) => (r.key === key ? { ...r, [name]: value } : r)));
  const amount = (r) => (parseFloat(r.quantity) || 0) * (parseFloat(r.rate) || 0);
  const subtotal = rows.reduce((sum, r) => sum + amount(r), 0);
  const taxAmount = (subtotal * (parseFloat(tax) || 0)) / 100;
  const f = form.fields;

  return (
    <>
      <Header title="New invoice" sub="The total updates as you type." />
      <form method="POST" className="grid main-side">
        <Csrf token={form.csrf} />
        <div className="stack">
          <section className="card pad fields">
            <Field field={f.client_id} label="Client" />
            <Field field={{ ...f.tax_rate, value: undefined }} label="Tax rate (%)" value={tax} min="0" max="100" onChange={(e) => setTax(e.target.value)} />
            <Field field={f.invoice_date} label="Invoice date" />
            <Field field={f.due_date} label="Due date" />
          </section>
          <section className="card pad">
            <h2>Items</h2>
            <div className="item head"><span>Description</span><span>Qty</span><span>Rate</span><span>Amount</span><span /></div>
            {rows.map((r, i) => (
              <div className="item" key={r.key}>
                <input name="item_description[]" aria-label="Description" placeholder="e.g. Web design" maxLength="200"
                  required={i === 0 || Boolean(r.rate)} value={r.description} onChange={(e) => set(r.key, 'description', e.target.value)} />
                <input name="item_quantity[]" aria-label="Quantity" type="number" step="0.01" min="0" value={r.quantity} onChange={(e) => set(r.key, 'quantity', e.target.value)} />
                <input name="item_rate[]" aria-label="Rate" type="number" step="0.01" min="0" placeholder="0.00" value={r.rate} onChange={(e) => set(r.key, 'rate', e.target.value)} />
                <output>{money(currency, amount(r))}</output>
                <button type="button" className="icon-btn danger" aria-label="Remove item" disabled={rows.length === 1}
                  onClick={() => setRows((all) => all.filter((x) => x.key !== r.key))}><Icon name="trash" /></button>
              </div>
            ))}
            <button type="button" className="btn" onClick={() => setRows((all) => [...all, blank()])}><Icon name="plus" />Add item</button>
          </section>
          <section className="card pad fields">
            <Field wide field={f.notes} placeholder="Terms and conditions..." />
          </section>
        </div>
        <aside className="card pad summary">
          <h2>Summary</h2>
          <div className="split"><span>Subtotal</span><span>{money(currency, subtotal)}</span></div>
          <div className="split"><span>Tax ({parseFloat(tax) || 0}%)</span><span>{money(currency, taxAmount)}</span></div>
          <div className="split total"><span>Total</span><span>{money(currency, subtotal + taxAmount)}</span></div>
          <button className="btn primary lg" name="create_invoice" value="">Create invoice</button>
        </aside>
      </form>
    </>
  );
}

const templates = [['classic', 'Classic', 'Navy bands, full grid'], ['modern', 'Modern', 'Teal accent, airy'], ['minimal', 'Minimal', 'Black and white']];

export function ViewInvoice({ invoice, from, client, items, payments, shell }) {
  const { currency } = shell.user;
  const [template, setTemplate] = useState(() => {
    try {
      const saved = localStorage.getItem('invoiceTemplate');
      return templates.some(([k]) => k === saved) ? saved : 'classic';
    } catch { return 'classic'; }
  });
  const choose = (key) => { setTemplate(key); try { localStorage.setItem('invoiceTemplate', key); } catch { /* storage blocked */ } };
  const m = (v) => money(currency, v);
  const paid = payments.reduce((s, p) => s + p.amount, 0);
  const party = (title, p) => (
    <div><h3>{title}</h3><strong>{p.name}</strong>
      {[p.address, p.phone, p.email, p.gst && `GST: ${p.gst}`].filter(Boolean).map((l, i) => <p key={i}>{l}</p>)}
    </div>
  );
  return (
    <>
      <Header title={`Invoice ${invoice.number}`} sub={<Badge status={invoice.status} />}>
        <a className="btn" href={invoice.urls.back}>Back</a>
        {['pending', 'overdue'].includes(invoice.status) && <a className="btn" href={invoice.urls.remind}><Icon name="mail" />Send reminder</a>}
        <a className="btn" href={invoice.urls.pay}><Icon name="card" />Record payment</a>
        <a className="btn primary" href={`${invoice.urls.pdf}?template=${template}`}><Icon name="download" />Download PDF</a>
      </Header>
      <div className="templates" role="group" aria-label="PDF template">
        {templates.map(([key, name, about]) => (
          <button key={key} className={`template ${key}${template === key ? ' active' : ''}`} aria-pressed={template === key} onClick={() => choose(key)}>
            <span className="swatch"><i /><i /><i /></span><span><strong>{name}</strong><small>{about}</small></span>
          </button>
        ))}
      </div>
      <article className={`sheet ${template}`}>
        <div className="sheet-head">
          <h2>{from.name}</h2>
          <div><b>INVOICE</b><p>{invoice.number}</p><p>Date: {date(invoice.date)}</p><p>Due: {date(invoice.due)}</p></div>
        </div>
        <div className="parties">{party('From', from)}{party('Bill to', client)}</div>
        <div className="scroll"><table>
          <thead><tr><th>Description</th><th className="num">Qty</th><th className="num">Rate</th><th className="num">Amount</th></tr></thead>
          <tbody>{items.map((i, n) => <tr key={n}><td>{i.description}</td><td className="num">{i.quantity}</td><td className="num">{m(i.rate)}</td><td className="num">{m(i.amount)}</td></tr>)}</tbody>
        </table></div>
        <div className="totals">
          <div className="split"><span>Subtotal</span><span>{m(invoice.subtotal)}</span></div>
          <div className="split"><span>Tax ({invoice.taxRate}%)</span><span>{m(invoice.tax)}</span></div>
          <div className="split total"><span>Total</span><span>{m(invoice.total)}</span></div>
          {paid > 0 && <><div className="split"><span>Paid</span><span>{m(paid)}</span></div>
            <div className="split"><strong>Balance due</strong><strong>{m(Math.max(0, invoice.total - paid))}</strong></div></>}
        </div>
        {invoice.notes && <div className="notes"><h3>Notes</h3><p>{invoice.notes}</p></div>}
      </article>
      {payments.length > 0 && (
        <section className="card">
          <div className="card-head"><h2>Payment history</h2></div>
          <div className="scroll"><table>
            <thead><tr><th>Date</th><th>Method</th><th>Transaction ID</th><th className="num">Amount</th></tr></thead>
            <tbody>{payments.map((p, n) => <tr key={n}><td>{date(p.date)}</td><td>{p.method}</td><td>{p.ref || '-'}</td><td className="num">{m(p.amount)}</td></tr>)}</tbody>
          </table></div>
        </section>
      )}
    </>
  );
}

export function RecordPayment({ form, invoice, shell }) {
  const { currency } = shell.user;
  const f = form.fields;
  const remaining = Math.max(0, invoice.total - invoice.paid);
  return (
    <div className="card pad narrow">
      <h1>Record payment</h1>
      <p className="muted">{invoice.number} · {invoice.client}</p>
      <div className="balance">
        <span>Total <b>{money(currency, invoice.total)}</b></span>
        <span>Paid <b>{money(currency, invoice.paid)}</b></span>
        <span>Remaining <b>{money(currency, remaining)}</b></span>
      </div>
      <form method="POST" className="fields">
        <Csrf token={form.csrf} />
        <Field wide field={{ ...f.amount, value: f.amount.value || (remaining ? remaining.toFixed(2) : '') }} min="0.01" />
        <Field field={f.payment_date} label="Date" />
        <Field field={f.payment_method} label="Method" />
        <Field wide field={f.transaction_id} label="Transaction ID (optional)" />
        <Field wide field={f.notes} label="Notes (optional)" />
        <button className="btn primary wide">Record payment</button>
        <a className="btn wide" href={invoice.url}>Cancel</a>
      </form>
    </div>
  );
}

export function Settings({ form }) {
  const f = form.fields;
  return (
    <>
      <Header title="Business settings" sub="These details appear on your invoices." />
      <form method="POST" className="card pad fields medium">
        <Csrf token={form.csrf} />
        <Field wide field={f.business_name} label="Business name" />
        <Field wide field={f.business_address} label="Business address" />
        <Field field={f.business_phone} label="Phone" />
        <Field field={f.business_email} label="Email" />
        <Field field={f.gst_number} label="GST number" />
        <Field field={f.currency_symbol} label="Currency symbol" />
        <button className="btn primary wide">Save settings</button>
      </form>
    </>
  );
}

export function Subscribe({ checkout, shell }) {
  const pay = () => {
    if (!window.Razorpay) { window.alert('Payment window could not load. Check your connection and try again.'); return; }
    new window.Razorpay({
      key: checkout.key, amount: checkout.amount, currency: 'INR', name: 'InvoiceFlow',
      description: 'Pro Monthly Subscription', order_id: checkout.orderId,
      handler: (response) => {
        const form = document.createElement('form');
        form.method = 'POST';
        form.action = checkout.callback;
        Object.entries(response).forEach(([name, value]) => {
          const input = Object.assign(document.createElement('input'), { type: 'hidden', name, value });
          form.appendChild(input);
        });
        document.body.appendChild(form);
        form.submit();
      },
      prefill: { name: shell.user.username, email: shell.user.email },
      theme: { color: '#1a237e' },
    }).open();
  };
  return (
    <div className="card pad narrow center">
      <span className="tile"><Icon name="crown" size={24} /></span>
      <h1>InvoiceFlow Pro</h1>
      <p className="muted">Unlimited invoicing, priority support, and recurring payments.</p>
      <p className="price">₹499 <small>/ month</small></p>
      <button className="btn primary lg block" onClick={pay}>Pay securely with Razorpay</button>
      <a className="btn block" href={shell.urls.dashboard}>Back to dashboard</a>
    </div>
  );
}
