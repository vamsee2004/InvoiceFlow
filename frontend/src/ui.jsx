import { useEffect, useRef } from 'react';

const paths = {
  dashboard: 'M3 3h8v8H3zM13 3h8v5h-8zM13 10h8v11h-8zM3 13h8v8H3z',
  invoice: 'M6 2h9l5 5v15H6zM14 2v6h6M9 13h8M9 17h8',
  clients: 'M9 11a4 4 0 100-8 4 4 0 000 8zM2 21c0-4 3-6 7-6s7 2 7 6M17 4a4 4 0 010 7M19 15c2 1 3 3 3 6',
  expense: 'M3 6h18v12H3zM12 15a3 3 0 100-6 3 3 0 000 6z',
  crown: 'M3 8l5 4 4-7 4 7 5-4-2 11H5z',
  settings: 'M4 6h16M4 12h16M4 18h16M9 4v4M15 10v4M7 16v4',
  logout: 'M10 4H4v16h6M15 8l5 4-5 4M20 12H9',
  plus: 'M12 5v14M5 12h14',
  download: 'M12 4v11M7 11l5 5 5-5M4 20h16',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6z',
  mail: 'M3 5h18v14H3zM3 6l9 7 9-7',
  card: 'M3 5h18v14H3zM3 10h18M7 15h4',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14',
  check: 'M4 12l5 5L20 6',
};

export const Icon = ({ name, size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={paths[name]} />
  </svg>
);

export const money = (symbol, value) =>
  `${symbol}${Number(value || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const date = (iso) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

export const Badge = ({ status }) => <span className={`badge ${status}`}>{status}</span>;

export const Header = ({ title, sub, children }) => (
  <header className="page-head">
    <div><h1>{title}</h1>{sub && <p>{sub}</p>}</div>
    <div className="actions">{children}</div>
  </header>
);

export const Empty = ({ icon, title, children }) => (
  <div className="empty"><Icon name={icon} size={32} /><strong>{title}</strong><div>{children}</div></div>
);

/** One WTForms field, rendered from the data sent by the server. */
export function Field({ field, label, wide, type, ...props }) {
  const common = { id: field.name, name: field.name, defaultValue: field.value, required: field.required, ...props };
  let input;
  if (field.type === 'SelectField') {
    input = <select {...common}>{field.choices.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>;
  } else if (field.type === 'TextAreaField') {
    input = <textarea rows="3" {...common} />;
  } else {
    const inferred = { PasswordField: 'password', DateField: 'date', DecimalField: 'number' }[field.type] || 'text';
    input = <input type={type || inferred} step={inferred === 'number' ? '0.01' : undefined} {...common} />;
  }
  return (
    <div className={`field${wide ? ' wide' : ''}`}>
      <label htmlFor={field.name}>{label || field.label}</label>
      {input}
      {field.errors.map((e) => <small className="error" key={e}>{e}</small>)}
    </div>
  );
}

export const Csrf = ({ token }) => <input type="hidden" name="csrf_token" value={token} />;

export function Modal({ open, onClose, title, children }) {
  const ref = useRef(null);
  useEffect(() => {
    if (open && !ref.current.open) ref.current.showModal();
    if (!open && ref.current.open) ref.current.close();
  }, [open]);
  return (
    <dialog ref={ref} onClose={onClose}>
      <div className="modal-head"><h2>{title}</h2><button type="button" className="close" onClick={onClose} aria-label="Close">×</button></div>
      {children}
    </dialog>
  );
}

export const DeleteButton = ({ action, message, label }) => (
  <form method="POST" action={action} onSubmit={(e) => { if (!window.confirm(message)) e.preventDefault(); }}>
    <button className="icon-btn danger" title={label} aria-label={label}><Icon name="trash" /></button>
  </form>
);

export const IconLink = ({ href, icon, label }) => (
  <a className="icon-btn" href={href} title={label} aria-label={label}><Icon name={icon} /></a>
);
