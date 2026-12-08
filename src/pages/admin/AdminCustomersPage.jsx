import { useCallback, useEffect, useState } from 'react';
import { Search, ShieldCheck, ShieldOff } from 'lucide-react';
import api, { extractErrorMessage } from '../../api/axiosClient';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, formatDate } from '../../utils/formatters';

export default function AdminCustomersPage() {
  const [customersData, setCustomersData] = useState({ content: [], totalElements: 0 });
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const params = { size: 50 };
      if (search.trim()) params.q = search.trim();
      const { data } = await api.get('/admin/customers', { params });
      setCustomersData(data);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to load customers'), 'error');
    } finally {
      setLoading(false);
    }
  }, [search, showToast]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const toggleStatus = async (customer) => {
    const nextActive = !customer.active;
    try {
      await api.patch(`/admin/customers/${customer.id}/status`, { active: nextActive });
      showToast(`${customer.fullName} is now ${nextActive ? 'active' : 'disabled'}`, 'info');
      loadCustomers();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Could not update customer status'), 'error');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div>
        <h1 style={{ fontSize: '1.65rem', fontWeight: 800 }}>Manage Customers</h1>
        <p style={{ margin: '0.2rem 0 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          {customersData.totalElements} registered customer accounts
        </p>
      </div>

      <div className="card" style={{ padding: '1rem' }}>
        <div style={{ position: 'relative', maxWidth: 420 }}>
          <Search size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input
            type="text"
            className="form-input"
            style={{ paddingLeft: '2rem' }}
            placeholder="Search customers by name, email, or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="card table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Customer</th>
              <th>Location</th>
              <th>Orders</th>
              <th>Total Spent</th>
              <th>Joined</th>
              <th>Status</th>
              <th style={{ textAlign: 'right' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} style={{ textAlign: 'center', padding: '2rem' }}>Loading customers...</td></tr>
            ) : customersData.content.length === 0 ? (
              <tr><td colSpan={7} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>No customers found</td></tr>
            ) : (
              customersData.content.map((c) => (
                <tr key={c.id}>
                  <td>
                    <div style={{ fontWeight: 700 }}>{c.fullName}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{c.email}</div>
                  </td>
                  <td style={{ color: 'var(--text-secondary)' }}>
                    {c.city ? `${c.city}${c.postalCode ? `, ${c.postalCode}` : ''}` : '—'}
                  </td>
                  <td><span className="badge badge-primary">{c.orderCount}</span></td>
                  <td><strong>{formatCurrency(c.totalSpent)}</strong></td>
                  <td style={{ color: 'var(--text-muted)' }}>{formatDate(c.createdAt)}</td>
                  <td>
                    <span className={`badge ${c.active ? 'badge-success' : 'badge-danger'}`}>
                      {c.active ? 'Active' : 'Disabled'}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <button
                      type="button"
                      className={`btn btn-sm ${c.active ? 'btn-secondary' : 'btn-primary'}`}
                      onClick={() => toggleStatus(c)}
                    >
                      {c.active ? <><ShieldOff size={14} /> Disable</> : <><ShieldCheck size={14} /> Activate</>}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
