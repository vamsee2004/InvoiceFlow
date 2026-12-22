import { Icon, Field, Csrf, Badge } from './ui.jsx';

const features = [
  ['invoice', 'PDF Invoices', 'Generate professional invoices with your branding, in three styles.'],
  ['card', 'Payment Tracking', 'Track pending, paid, and overdue invoices in one dashboard.'],
  ['mail', 'Email Reminders', 'Send payment reminders to clients in one click.'],
];

export function Landing({ shell }) {
  return (
    <>
      <section className="hero">
        <div>
          <h1>Simple invoicing for freelancers & small businesses</h1>
          <p>Create professional PDF invoices, track payments, manage clients, and get paid faster.</p>
          <div className="actions">
            <a className="btn primary lg" href={shell.urls.register}>Get Started Free</a>
            <a className="btn lg" href={shell.urls.login}>Already have an account?</a>
          </div>
        </div>
        <div className="mock" aria-hidden="true">
          <div className="mock-head"><strong>Sample invoice</strong><Badge status="paid" /></div>
          {[['Website design', '₹24,000'], ['Hosting setup', '₹3,500'], ['GST (18%)', '₹4,950']].map(([a, b]) => (
            <div className="mock-row" key={a}><span>{a}</span><span>{b}</span></div>
          ))}
          <div className="mock-row total"><span>Total</span><span>₹32,450</span></div>
        </div>
      </section>
      <section className="grid three">
        {features.map(([icon, title, text]) => (
          <article className="card pad" key={title}>
            <span className="tile"><Icon name={icon} size={22} /></span>
            <h3>{title}</h3><p className="muted">{text}</p>
          </article>
        ))}
      </section>
    </>
  );
}

const Auth = ({ title, sub, children, foot }) => (
  <div className="card pad narrow">
    <h1>{title}</h1><p className="muted">{sub}</p>
    {children}
    <p className="muted center">{foot}</p>
  </div>
);

export function Login({ form, shell }) {
  return (
    <Auth title="Welcome back" sub="Log in to your account"
      foot={<>Don't have an account? <a href={shell.urls.register}>Register here</a></>}>
      <form method="POST" className="fields">
        <Csrf token={form.csrf} />
        <Field wide field={form.fields.email} type="email" placeholder="you@example.com" autoComplete="email" />
        <Field wide field={form.fields.password} autoComplete="current-password" />
        <label className="check wide"><input type="checkbox" name="remember" value="y" /> Remember me</label>
        <button className="btn primary wide">Log in</button>
      </form>
    </Auth>
  );
}

export function Register({ form, shell }) {
  const f = form.fields;
  return (
    <Auth title="Create account" sub="Start sending invoices"
      foot={<>Already have an account? <a href={shell.urls.login}>Log in</a></>}>
      <form method="POST" className="fields">
        <Csrf token={form.csrf} />
        <Field wide field={f.username} minLength="3" maxLength="20" />
        <Field wide field={f.email} type="email" />
        <Field field={f.password} minLength="6" autoComplete="new-password" />
        <Field field={f.confirm_password} label="Confirm password" autoComplete="new-password" />
        <Field wide field={f.business_name} label="Business name (optional)" />
        <button className="btn primary wide">Register</button>
      </form>
    </Auth>
  );
}
