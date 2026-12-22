import { useState } from 'react';
import { Icon } from './ui.jsx';

const nav = [
  ['dashboard', 'Dashboard', 'dashboard', ['dashboard']],
  ['clients', 'Clients', 'clients', ['clients']],
  ['invoices', 'Invoices', 'invoice', ['invoices', 'createInvoice', 'viewInvoice', 'recordPayment']],
  ['expenses', 'Expenses', 'expense', ['expenses']],
  ['subscribe', 'Subscription', 'crown', ['subscribe']],
];

function Flash({ category, message }) {
  const [shown, setShown] = useState(true);
  if (!shown) return null;
  return (
    <div className={`flash ${category}`} role="status">
      <span>{message}</span>
      <button className="close" onClick={() => setShown(false)} aria-label="Dismiss">×</button>
    </div>
  );
}

export default function Layout({ shell, page, children }) {
  const [open, setOpen] = useState(false);
  const { user, urls, flashes } = shell;
  return (
    <>
      <nav className="topbar">
        <div className="wrap">
          <a className="brand" href={user ? urls.dashboard : urls.index}>
            <span className="logo"><Icon name="invoice" /></span>InvoiceFlow
          </a>
          {user ? (
            <>
              <button className="menu" onClick={() => setOpen(!open)} aria-expanded={open}>Menu</button>
              <div className={`links${open ? ' open' : ''}`}>
                {nav.map(([key, label, icon, active]) => (
                  <a key={key} href={urls[key]} className={active.includes(page) ? 'active' : ''}>
                    <Icon name={icon} size={16} />{label}
                  </a>
                ))}
                <span className="spacer" />
                <a href={urls.settings} className={page === 'settings' ? 'active' : ''}><Icon name="settings" size={16} />{user.username}</a>
                <a href={urls.logout}><Icon name="logout" size={16} />Logout</a>
              </div>
            </>
          ) : (
            <div className="guest">
              <a href={urls.login}>Log in</a>
              <a className="btn primary" href={urls.register}>Get started</a>
            </div>
          )}
        </div>
      </nav>
      <main className="wrap">
        {flashes.map(([category, message], i) => <Flash key={i} category={category} message={message} />)}
        {children}
      </main>
      <footer>© {new Date().getFullYear()} InvoiceFlow. Built for freelancers and small businesses.</footer>
    </>
  );
}
