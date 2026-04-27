import { useState } from 'react';
import { LockKeyhole, Mail, ShieldCheck } from 'lucide-react';

export function LoginForm({ onLogin, isLoading, error }) {
  const [form, setForm] = useState({
    email: 'admin@invoicepro.test',
    password: 'password123',
  });

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    await onLogin(form);
  };

  return (
    <div className="login-shell">
      <section className="login-hero">
        <div className="eyebrow">Operations workspace</div>
        <h1>Invoice operations for teams that need clarity, not clutter.</h1>
        <p>
          Track customers, manage invoices, and monitor revenue from one focused admin
          workspace.
        </p>

        <div className="login-highlights">
          <div className="highlight-item">
            <ShieldCheck size={18} />
            <span>Token-based API access</span>
          </div>
          <div className="highlight-item">
            <Mail size={18} />
            <span>Reusable customer and invoice workflows</span>
          </div>
          <div className="highlight-item">
            <LockKeyhole size={18} />
            <span>Persistent SQLite demo environment</span>
          </div>
        </div>
      </section>

      <section className="login-panel">
        <div className="panel-heading">
          <h2>Sign in</h2>
          <p>Use the seeded admin account to review the dashboard.</p>
        </div>

        <form className="stack-form" onSubmit={handleSubmit}>
          <label className="field">
            <span>Email</span>
            <input
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              placeholder="admin@invoicepro.test"
              autoComplete="username"
              required
            />
          </label>

          <label className="field">
            <span>Password</span>
            <input
              name="password"
              type="password"
              value={form.password}
              onChange={handleChange}
              placeholder="password123"
              autoComplete="current-password"
              required
            />
          </label>

          {error ? <div className="form-alert form-alert-error">{error}</div> : null}

          <button className="primary-button" type="submit" disabled={isLoading}>
            {isLoading ? 'Signing in...' : 'Open dashboard'}
          </button>
        </form>

        <div className="demo-credentials">
          <strong>Demo credentials</strong>
          <span>admin@invoicepro.test</span>
          <span>password123</span>
        </div>
      </section>
    </div>
  );
}
