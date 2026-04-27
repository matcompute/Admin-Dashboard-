import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  DollarSign,
  FileText,
  PieChart,
  Users,
} from 'lucide-react';
import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';
import { dashboardAPI, readErrorMessage } from '../api/client';
import { capitalize, formatCurrency, formatDate } from '../utils/formatters';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

export function DashboardStats({ refreshKey }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchStats();
  }, [refreshKey]);

  const fetchStats = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await dashboardAPI.getSummary();
      setStats(response.data);
    } catch (err) {
      setError(readErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const chartData = useMemo(() => {
    const series = stats?.revenue_series ?? [];

    return {
      labels: series.map((item) => item.label),
      datasets: [
        {
          label: 'Cash collected',
          data: series.map((item) => item.total),
          borderRadius: 6,
          backgroundColor: '#14b8a6',
          maxBarThickness: 42,
        },
      ],
    };
  }, [stats]);

  if (loading) return <div className="panel">Loading dashboard...</div>;
  if (error) return <div className="form-alert form-alert-error">{error}</div>;
  if (!stats) return null;

  return (
    <div className="workspace-grid">
      <div className="stats-grid">
        <StatCard
          title="Collected revenue"
          value={formatCurrency(stats.totals.paid_revenue)}
          icon={<DollarSign size={18} />}
          note={`${stats.totals.collection_rate}% collection rate`}
        />
        <StatCard
          title="Open balance"
          value={formatCurrency(stats.totals.open_balance)}
          icon={<AlertCircle size={18} />}
          note={`${stats.totals.overdue_invoices} overdue invoices`}
        />
        <StatCard
          title="Invoices"
          value={stats.totals.invoices}
          icon={<FileText size={18} />}
          note="Across the active customer base"
        />
        <StatCard
          title="Customers"
          value={stats.totals.customers}
          icon={<Users size={18} />}
          note="Tracked in the operations workspace"
        />
      </div>

      <div className="overview-grid">
        <section className="chart-panel">
          <div className="section-heading">
            <div>
              <h3>Revenue trend</h3>
              <p className="muted-text">Cash collected over the last six months.</p>
            </div>
            <BarChart3 size={20} />
          </div>

          <Bar
            data={chartData}
            options={{
              responsive: true,
              maintainAspectRatio: false,
              plugins: {
                legend: {
                  display: false,
                },
              },
              scales: {
                y: {
                  ticks: {
                    callback: (value) => `$${value}`,
                  },
                },
              },
            }}
            height={280}
          />
        </section>

        <section className="breakdown-panel">
          <div className="section-heading">
            <div>
              <h3>Status mix</h3>
              <p className="muted-text">Current invoice distribution.</p>
            </div>
            <PieChart size={20} />
          </div>

          <div className="breakdown-list">
            {stats.status_breakdown.map((item) => {
              const total = stats.totals.invoices || 1;
              const width = Math.max((item.value / total) * 100, item.value ? 8 : 0);

              return (
                <div className="breakdown-item" key={item.label}>
                  <div>
                    <strong>{item.label}</strong>
                    <div className="subtle-text">{item.value} records</div>
                  </div>
                  <div className="breakdown-track">
                    <div className="breakdown-fill" style={{ width: `${width}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <section className="table-panel">
        <div className="section-heading">
          <div>
            <h3>Recent invoices</h3>
            <p className="muted-text">Latest activity that needs finance visibility.</p>
          </div>
        </div>

        {stats.recent_invoices.length ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Customer</th>
                  <th>Issued</th>
                  <th>Due</th>
                  <th>Status</th>
                  <th>Balance</th>
                </tr>
              </thead>
              <tbody>
                {stats.recent_invoices.map((invoice) => (
                  <tr key={invoice.id}>
                    <td>
                      <strong>{invoice.invoice_number}</strong>
                      <span className="subtle-text">{invoice.title}</span>
                    </td>
                    <td>
                      <strong>{invoice.customer?.company || invoice.customer?.name}</strong>
                      <span className="subtle-text">{invoice.customer?.name}</span>
                    </td>
                    <td>{formatDate(invoice.issue_date)}</td>
                    <td>{formatDate(invoice.due_date)}</td>
                    <td>
                      <span className={`status-pill status-${invoice.display_status}`}>
                        {capitalize(invoice.display_status)}
                      </span>
                    </td>
                    <td>{formatCurrency(invoice.balance_due)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">No invoice activity yet.</div>
        )}
      </section>
    </div>
  );
}

function StatCard({ title, value, icon, note }) {
  return (
    <div className="stat-card">
      <div className="stat-header">
        <span>{title}</span>
        <span>{icon}</span>
      </div>
      <div>
        <p className="stat-value">{value}</p>
        <p className="stat-note">{note}</p>
      </div>
    </div>
  );
}
