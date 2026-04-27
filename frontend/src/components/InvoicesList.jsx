import { useEffect, useMemo, useState } from 'react';
import { Coins, Edit2, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { customerAPI, invoiceAPI, readErrorMessage } from '../api/client';
import { capitalize, formatCurrency, formatDate } from '../utils/formatters';

const EMPTY_INVOICE_FORM = {
  customer_id: '',
  invoice_number: '',
  title: '',
  issue_date: '',
  due_date: '',
  total_amount: '',
  status: 'draft',
  notes: '',
};

const EMPTY_PAYMENT_FORM = {
  amount: '',
  payment_date: '',
  payment_method: 'Bank transfer',
  reference: '',
};

export function InvoicesList({ refreshKey, onDataChange }) {
  const [invoices, setInvoices] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [form, setForm] = useState(EMPTY_INVOICE_FORM);
  const [editingId, setEditingId] = useState(null);
  const [paymentInvoiceId, setPaymentInvoiceId] = useState(null);
  const [paymentForm, setPaymentForm] = useState(EMPTY_PAYMENT_FORM);

  useEffect(() => {
    fetchInvoices();
    fetchCustomers();
  }, [refreshKey, search, status]);

  const fetchInvoices = async () => {
    setLoading(true);

    try {
      const response = await invoiceAPI.getInvoices({ search, status });
      setInvoices(response.data.data || response.data);
      setError(null);
    } catch (err) {
      setError(readErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const fetchCustomers = async () => {
    try {
      const response = await customerAPI.getCustomers({});
      setCustomers(response.data.data || response.data);
    } catch {
      // Keep invoice view usable even if customer refresh fails.
    }
  };

  const statusOptions = useMemo(
    () => [
      { value: '', label: 'All statuses' },
      { value: 'draft', label: 'Draft' },
      { value: 'sent', label: 'Sent' },
      { value: 'overdue', label: 'Overdue' },
      { value: 'paid', label: 'Paid' },
    ],
    []
  );

  const resetInvoiceForm = () => {
    setForm(EMPTY_INVOICE_FORM);
    setEditingId(null);
  };

  const handleFormChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const handlePaymentChange = (event) => {
    const { name, value } = event.target;
    setPaymentForm((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      if (editingId) {
        await invoiceAPI.updateInvoice(editingId, form);
        setMessage('Invoice updated.');
      } else {
        await invoiceAPI.createInvoice(form);
        setMessage('Invoice created.');
      }

      setError(null);
      resetInvoiceForm();
      await fetchInvoices();
      onDataChange();
    } catch (err) {
      setMessage('');
      setError(readErrorMessage(err));
    }
  };

  const startEdit = (invoice) => {
    setEditingId(invoice.id);
    setForm({
      customer_id: String(invoice.customer_id),
      invoice_number: invoice.invoice_number,
      title: invoice.title,
      issue_date: invoice.issue_date,
      due_date: invoice.due_date,
      total_amount: String(invoice.total_amount),
      status: invoice.status === 'paid' || invoice.status === 'overdue' ? 'sent' : invoice.status,
      notes: invoice.notes || '',
    });
    setMessage('');
    setError(null);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this invoice?')) return;

    try {
      await invoiceAPI.deleteInvoice(id);
      setInvoices(invoices.filter((invoice) => invoice.id !== id));
      setMessage('Invoice deleted.');
      onDataChange();
    } catch (err) {
      setError(readErrorMessage(err));
    }
  };

  const openPaymentForm = (invoice) => {
    setPaymentInvoiceId(invoice.id);
    setPaymentForm({
      amount: String(invoice.balance_due),
      payment_date: new Date().toISOString().slice(0, 10),
      payment_method: 'Bank transfer',
      reference: '',
    });
    setMessage('');
    setError(null);
  };

  const handlePaymentSubmit = async (event) => {
    event.preventDefault();

    if (!paymentInvoiceId) {
      return;
    }

    try {
      await invoiceAPI.addPayment(paymentInvoiceId, paymentForm);
      setMessage('Payment recorded.');
      setPaymentInvoiceId(null);
      setPaymentForm(EMPTY_PAYMENT_FORM);
      await fetchInvoices();
      onDataChange();
    } catch (err) {
      setError(readErrorMessage(err));
    }
  };

  if (loading) return <div className="panel">Loading invoices...</div>;

  return (
    <div className="workspace-grid">
      <section className="panel">
        <div className="section-heading">
          <div>
            <h3>{editingId ? 'Edit invoice' : 'New invoice'}</h3>
            <p className="muted-text">Prepare a billable record with due dates and payment tracking.</p>
          </div>
        </div>

        <form className="form-grid" onSubmit={handleSubmit}>
          <label className="field">
            <span>Customer</span>
            <select name="customer_id" value={form.customer_id} onChange={handleFormChange} required>
              <option value="">Select customer</option>
              {customers.map((customer) => (
                <option key={customer.id} value={customer.id}>
                  {customer.company || customer.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Invoice number</span>
            <input
              name="invoice_number"
              value={form.invoice_number}
              onChange={handleFormChange}
              placeholder="INV-2026-0012"
              required
            />
          </label>
          <label className="field field-full">
            <span>Title</span>
            <input
              name="title"
              value={form.title}
              onChange={handleFormChange}
              placeholder="Quarterly maintenance package"
              required
            />
          </label>
          <label className="field">
            <span>Issue date</span>
            <input name="issue_date" type="date" value={form.issue_date} onChange={handleFormChange} required />
          </label>
          <label className="field">
            <span>Due date</span>
            <input name="due_date" type="date" value={form.due_date} onChange={handleFormChange} required />
          </label>
          <label className="field">
            <span>Total amount</span>
            <input
              name="total_amount"
              type="number"
              min="0.01"
              step="0.01"
              value={form.total_amount}
              onChange={handleFormChange}
              required
            />
          </label>
          <label className="field">
            <span>Status</span>
            <select name="status" value={form.status} onChange={handleFormChange}>
              <option value="draft">Draft</option>
              <option value="sent">Sent</option>
            </select>
          </label>
          <label className="field field-full">
            <span>Notes</span>
            <textarea name="notes" value={form.notes} onChange={handleFormChange} />
          </label>

          <div className="field-full form-actions">
            <button className="primary-button" type="submit">
              <Plus size={16} />
              {editingId ? 'Save invoice' : 'Create invoice'}
            </button>
            <button className="ghost-button" type="button" onClick={resetInvoiceForm}>
              <RotateCcw size={16} />
              Reset
            </button>
          </div>
        </form>

        {error ? <div className="form-alert form-alert-error">{error}</div> : null}
        {message ? <div className="form-alert form-alert-success">{message}</div> : null}
      </section>

      <section className="table-panel">
        <div className="section-heading">
          <div>
            <h3>Invoice register</h3>
            <p className="muted-text">Filter by customer, title, invoice number, or payment status.</p>
          </div>
          <div className="toolbar">
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search invoices"
            />
            <select value={status} onChange={(event) => setStatus(event.target.value)}>
              {statusOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {invoices.length ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Customer</th>
                  <th>Dates</th>
                  <th>Total</th>
                  <th>Balance</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((invoice) => (
                  <tr key={invoice.id}>
                    <td>
                      <strong>{invoice.invoice_number}</strong>
                      <span className="subtle-text">{invoice.title}</span>
                    </td>
                    <td>
                      <strong>{invoice.customer?.company || invoice.customer?.name}</strong>
                      <span className="subtle-text">{invoice.customer?.name}</span>
                    </td>
                    <td>
                      <strong>{formatDate(invoice.issue_date)}</strong>
                      <span className="subtle-text">Due {formatDate(invoice.due_date)}</span>
                    </td>
                    <td>{formatCurrency(invoice.total_amount)}</td>
                    <td>{formatCurrency(invoice.balance_due)}</td>
                    <td>
                      <span className={`status-pill status-${invoice.display_status}`}>
                        {capitalize(invoice.display_status)}
                      </span>
                    </td>
                    <td>
                      <div className="table-actions">
                        <button className="ghost-button" type="button" onClick={() => startEdit(invoice)}>
                          <Edit2 size={16} />
                          Edit
                        </button>
                        <button
                          className="secondary-button"
                          type="button"
                          onClick={() => openPaymentForm(invoice)}
                          disabled={Number(invoice.balance_due) <= 0}
                        >
                          <Coins size={16} />
                          Payment
                        </button>
                        <button
                          className="danger-button"
                          type="button"
                          onClick={() => handleDelete(invoice.id)}
                        >
                          <Trash2 size={16} />
                          Delete
                        </button>
                      </div>

                      {paymentInvoiceId === invoice.id ? (
                        <form className="stack-form" onSubmit={handlePaymentSubmit}>
                          <label className="field">
                            <span>Amount</span>
                            <input
                              name="amount"
                              type="number"
                              min="0.01"
                              step="0.01"
                              value={paymentForm.amount}
                              onChange={handlePaymentChange}
                              required
                            />
                          </label>
                          <label className="field">
                            <span>Payment date</span>
                            <input
                              name="payment_date"
                              type="date"
                              value={paymentForm.payment_date}
                              onChange={handlePaymentChange}
                              required
                            />
                          </label>
                          <label className="field">
                            <span>Method</span>
                            <select
                              name="payment_method"
                              value={paymentForm.payment_method}
                              onChange={handlePaymentChange}
                            >
                              <option>Bank transfer</option>
                              <option>Card</option>
                              <option>Wire</option>
                              <option>Cash</option>
                            </select>
                          </label>
                          <label className="field">
                            <span>Reference</span>
                            <input
                              name="reference"
                              value={paymentForm.reference}
                              onChange={handlePaymentChange}
                            />
                          </label>
                          <div className="form-actions">
                            <button className="primary-button" type="submit">
                              Save payment
                            </button>
                            <button
                              className="ghost-button"
                              type="button"
                              onClick={() => setPaymentInvoiceId(null)}
                            >
                              Cancel
                            </button>
                          </div>
                        </form>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">No invoices match the current filters.</div>
        )}
      </section>
    </div>
  );
}
