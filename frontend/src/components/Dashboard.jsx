import { useMemo, useState } from 'react';
import {
  Building2,
  FileText,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  UserCircle2,
} from 'lucide-react';
import { DashboardStats } from './DashboardStats';
import { InvoicesList } from './InvoicesList';
import { CustomersList } from './CustomersList';

export function Dashboard({ user, onLogout }) {
  const [activeTab, setActiveTab] = useState('overview');
  const [refreshKey, setRefreshKey] = useState(0);

  const pageTitle = useMemo(() => {
    if (activeTab === 'invoices') {
      return 'Invoices';
    }

    if (activeTab === 'customers') {
      return 'Customers';
    }

    return 'Overview';
  }, [activeTab]);

  const triggerRefresh = () => {
    setRefreshKey((current) => current + 1);
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand-copy">
          <div className="brand-mark">IO</div>
          <h1>Invoice Operations</h1>
          <p>Admin workspace for customers, invoices, and collections.</p>
        </div>

        <nav className="nav-stack">
          <NavItem
            icon={<LayoutDashboard size={18} />}
            label="Overview"
            active={activeTab === 'overview'}
            onClick={() => setActiveTab('overview')}
          />
          <NavItem
            icon={<FileText size={18} />}
            label="Invoices"
            active={activeTab === 'invoices'}
            onClick={() => setActiveTab('invoices')}
          />
          <NavItem
            icon={<Building2 size={18} />}
            label="Customers"
            active={activeTab === 'customers'}
            onClick={() => setActiveTab('customers')}
          />
        </nav>

        <div className="sidebar-footer">
          <div className="highlight-item">
            <ShieldCheck size={16} />
            <span>Sanctum API tokens</span>
          </div>
          <button
            onClick={onLogout}
            className="nav-button"
          >
            <LogOut size={18} />
            Logout
          </button>
        </div>
      </aside>

      <main className="content-area">
        <header className="topbar">
          <div>
            <h2>{pageTitle}</h2>
            <p className="muted-text">
              Keep revenue, follow-up, and customer activity visible in one place.
            </p>
          </div>

          <div className="user-chip">
            <UserCircle2 size={18} />
            <span>{user.name}</span>
            <span className="subtle-text">{user.role}</span>
          </div>
        </header>

        {activeTab === 'overview' ? <DashboardStats refreshKey={refreshKey} /> : null}
        {activeTab === 'invoices' ? (
          <InvoicesList refreshKey={refreshKey} onDataChange={triggerRefresh} />
        ) : null}
        {activeTab === 'customers' ? (
          <CustomersList refreshKey={refreshKey} onDataChange={triggerRefresh} />
        ) : null}
      </main>
    </div>
  );
}

function NavItem({ icon, label, active, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`nav-button ${active ? 'active' : ''}`}
    >
      {icon}
      {label}
    </button>
  );
}
