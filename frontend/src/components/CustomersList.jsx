import { useEffect, useState } from 'react';
import { Edit2, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { customerAPI, readErrorMessage } from '../api/client';
import { formatCurrency } from '../utils/formatters';

const EMPTY_FORM = {
  name: '',
  email: '',
  company: '',
  phone: '',
  address: '',
};

export function CustomersList({ refreshKey, onDataChange }) {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState('');
  const [search, setSearch] = useState('');
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);

  useEffect(() => {
    fetchCustomers();
  }, [refreshKey, search]);

  const fetchCustomers = async () => {
    setLoading(true);

    try {
      const response = await customerAPI.getCustomers({ search });
      setCustomers(response.data.data || response.data);
      setError(null);
    } catch (err) {
      setError(readErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      if (editingId) {
        await customerAPI.updateCustomer(editingId, form);
        setMessage('Customer updated.');
      } else {
        await customerAPI.createCustomer(form);
        setMessage('Customer created.');
      }

      setError(null);
      resetForm();
      await fetchCustomers();
      onDataChange();
    } catch (err) {
      setMessage('');
      setError(readErrorMessage(err));
    }
  };

  const startEdit = (customer) => {
    setEditingId(customer.id);
    setForm({
      name: customer.name || '',
      email: customer.email || '',
      company: customer.company || '',
      phone: customer.phone || '',
      address: customer.address || '',
    });
    setMessage('');
    setError(null);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this customer?')) return;

    try {
      await customerAPI.deleteCustomer(id);
      setCustomers(customers.filter((customer) => customer.id !== id));
      setMessage('Customer deleted.');
      onDataChange();
    } catch (err) {
      setError(readErrorMessage(err));
    }
  };

  if (loading) return <div className="panel">Loading customers...</div>;

  return (
    <div className="workspace-grid">
      <section className="panel">
        <div className="section-heading">
          <div>
            <h3>{editingId ? 'Edit customer' : 'New customer'}</h3>
            <p className="muted-text">Maintain clean customer records for billing and follow-up.</p>
          </div>
        </div>

        <form className="form-grid" onSubmit={handleSubmit}>
          <label className="field">
            <span>Name</span>
            <input name="name" value={form.name} onChange={handleChange} required />
          </label>
          <label className="field">
            <span>Email</span>
            <input name="email" type="email" value={form.email} onChange={handleChange} required />
          </label>
          <label className="field">
            <span>Company</span>
            <input name="company" value={form.company} onChange={handleChange} />
          </label>
          <label className="field">
            <span>Phone</span>
            <input name="phone" value={form.phone} onChange={handleChange} required />
          </label>
          <label className="field field-full">
            <span>Address</span>
            <textarea name="address" value={form.address} onChange={handleChange} />
          </label>

          <div className="field-full form-actions">
            <button className="primary-button" type="submit">
              <Plus size={16} />
              {editingId ? 'Save customer' : 'Create customer'}
            </button>
            <button className="ghost-button" type="button" onClick={resetForm}>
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
            <h3>Customer directory</h3>
            <p className="muted-text">Search by customer, company, or email.</p>
          </div>
          <div className="toolbar">
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search customers"
            />
          </div>
        </div>

        {customers.length ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Company</th>
                  <th>Phone</th>
                  <th>Invoices</th>
                  <th>Total billed</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((customer) => (
                  <tr key={customer.id}>
                    <td>
                      <strong>{customer.name}</strong>
                      <span className="subtle-text">{customer.email}</span>
                    </td>
                    <td>{customer.company || '-'}</td>
                    <td>{customer.phone}</td>
                    <td>{customer.invoices_count || 0}</td>
                    <td>{formatCurrency(customer.invoiced_total || 0)}</td>
                    <td>
                      <div className="table-actions">
                        <button className="ghost-button" type="button" onClick={() => startEdit(customer)}>
                          <Edit2 size={16} />
                          Edit
                        </button>
                        <button
                          className="danger-button"
                          type="button"
                          onClick={() => handleDelete(customer.id)}
                        >
                          <Trash2 size={16} />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">No customers match the current search.</div>
        )}
      </section>
    </div>
  );
}
