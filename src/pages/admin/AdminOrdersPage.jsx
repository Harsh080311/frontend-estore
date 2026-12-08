import { useCallback, useEffect, useState } from 'react';
import { Search, Eye, X } from 'lucide-react';
import api, { extractErrorMessage } from '../../api/axiosClient';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, formatDateTime, getOrderStatusBadgeClass } from '../../utils/formatters';

const ORDER_STATUSES = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

export default function AdminOrdersPage() {
  const [ordersData, setOrdersData] = useState({ content: [], totalElements: 0 });
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [statusForm, setStatusForm] = useState({ status: 'PENDING', trackingNumber: '', note: '' });
  const [updating, setUpdating] = useState(false);

  const { showToast } = useToast();

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const params = { size: 50 };
      if (search.trim()) params.q = search.trim();
      if (statusFilter) params.status = statusFilter;
      const { data } = await api.get('/admin/orders', { params });
      setOrdersData(data);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to load orders'), 'error');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, showToast]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const openOrderModal = (order) => {
    setSelectedOrder(order);
    setStatusForm({
      status: order.status,
      trackingNumber: order.trackingNumber || '',
      note: ''
    });
  };

  const handleUpdateStatus = async (e) => {
    e.preventDefault();
    if (!selectedOrder) return;
    setUpdating(true);
    try {
      const { data } = await api.patch(`/admin/orders/${selectedOrder.id}/status`, statusForm);
      setSelectedOrder(data);
      showToast(`Order ${data.orderNumber} updated to ${data.status}`, 'success');
      loadOrders();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to update order status'), 'error');
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div>
        <h1 style={{ fontSize: '1.65rem', fontWeight: 800 }}>Manage Orders</h1>
        <p style={{ margin: '0.2rem 0 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          {ordersData.totalElements} total orders across all customers
        </p>
      </div>

      <div className="card" style={{ padding: '1rem', display: 'flex', gap: '0.85rem', flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: '1 1 240px' }}>
          <Search size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input
            type="text"
            className="form-input"
            style={{ paddingLeft: '2rem' }}
            placeholder="Search order #, customer name, or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="form-select"
          style={{ width: 'auto', minWidth: 190 }}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">All Statuses</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      <div className="card table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Order #</th>
              <th>Customer</th>
              <th>Items</th>
              <th>Total</th>
              <th>Payment</th>
              <th>Status</th>
              <th>Date</th>
              <th style={{ textAlign: 'right' }}>Manage</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={8} style={{ textAlign: 'center', padding: '2rem' }}>Loading orders...</td></tr>
            ) : ordersData.content.length === 0 ? (
              <tr><td colSpan={8} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>No orders match the current filter</td></tr>
            ) : (
              ordersData.content.map((o) => (
                <tr key={o.id}>
                  <td><strong>{o.orderNumber}</strong></td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{o.customerName}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{o.customerEmail}</div>
                  </td>
                  <td>{o.items.length} items</td>
                  <td><strong>{formatCurrency(o.totalAmount)}</strong></td>
                  <td>
                    <span className="badge badge-neutral">{o.paymentMethod}</span>
                  </td>
                  <td><span className={getOrderStatusBadgeClass(o.status)}>{o.status}</span></td>
                  <td style={{ color: 'var(--text-muted)', fontSize: '0.83rem' }}>{formatDateTime(o.createdAt)}</td>
                  <td style={{ textAlign: 'right' }}>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => openOrderModal(o)}>
                      <Eye size={14} /> Details
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {selectedOrder && (
        <div className="modal-backdrop">
          <div className="modal-panel" style={{ maxWidth: 680 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <div>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 800 }}>{selectedOrder.orderNumber}</h2>
                <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                  {selectedOrder.customerName} ({selectedOrder.customerEmail})
                </span>
              </div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSelectedOrder(null)}>
                <X size={18} />
              </button>
            </div>

            <div style={{ background: 'var(--surface-muted)', padding: '0.9rem', borderRadius: 'var(--radius-sm)', marginBottom: '1rem', fontSize: '0.88rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <div><strong>Shipping To:</strong> {selectedOrder.shippingName}, {selectedOrder.shippingAddress}, {selectedOrder.shippingCity} {selectedOrder.shippingPostalCode} · {selectedOrder.shippingPhone}</div>
              <div><strong>Payment:</strong> {selectedOrder.paymentMethod} ({selectedOrder.paymentStatus}){selectedOrder.razorpayPaymentId ? ` · Razorpay ID: ${selectedOrder.razorpayPaymentId}` : ''}</div>
            </div>

            <div style={{ marginBottom: '1.15rem' }}>
              <strong style={{ fontSize: '0.9rem', display: 'block', marginBottom: '0.5rem' }}>Order Line Items</strong>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                {selectedOrder.items.map((item) => (
                  <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem', paddingBottom: '0.4rem', borderBottom: '1px solid var(--border)' }}>
                    <span>{item.productName} × {item.quantity}</span>
                    <strong>{formatCurrency(item.lineTotal)}</strong>
                  </div>
                ))}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.6rem', fontWeight: 800 }}>
                <span>Total (incl. shipping &amp; tax)</span>
                <span>{formatCurrency(selectedOrder.totalAmount)}</span>
              </div>
            </div>

            <form onSubmit={handleUpdateStatus} style={{ borderTop: '1px solid var(--border)', paddingTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <strong style={{ fontSize: '0.95rem' }}>Update Fulfillment Status</strong>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
                <div className="form-group">
                  <label className="form-label">Order Status</label>
                  <select
                    className="form-select"
                    value={statusForm.status}
                    onChange={(e) => setStatusForm({ ...statusForm, status: e.target.value })}
                  >
                    {ORDER_STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Tracking Number</label>
                  <input
                    className="form-input"
                    value={statusForm.trackingNumber}
                    onChange={(e) => setStatusForm({ ...statusForm, trackingNumber: e.target.value })}
                    placeholder="TRK-..."
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Status Note (shown on customer timeline)</label>
                <input
                  className="form-input"
                  value={statusForm.note}
                  onChange={(e) => setStatusForm({ ...statusForm, note: e.target.value })}
                  placeholder="e.g. Dispatched via Express Courier"
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setSelectedOrder(null)}>Close</button>
                <button type="submit" className="btn btn-primary" disabled={updating}>
                  {updating ? 'Updating...' : 'Save Fulfillment Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
