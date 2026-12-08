import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Truck, Package, XCircle, MapPin, CreditCard } from 'lucide-react';
import api, { extractErrorMessage } from '../api/axiosClient';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatDateTime, getOrderStatusBadgeClass, handleImageError } from '../utils/formatters';

const TIMELINE_FLOW = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED'];

export default function OrderDetailPage() {
  const { orderNumber } = useParams();
  const { showToast } = useToast();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelling, setCancelling] = useState(false);

  const loadOrder = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get(`/orders/${encodeURIComponent(orderNumber)}`);
      setOrder(data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Order not found'));
    } finally {
      setLoading(false);
    }
  }, [orderNumber]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  const handleCancelOrder = async () => {
    if (!window.confirm('Are you sure you want to cancel this order? Stock will be restored immediately.')) {
      return;
    }
    setCancelling(true);
    try {
      const { data } = await api.patch(`/orders/${encodeURIComponent(orderNumber)}/cancel`);
      setOrder(data);
      showToast('Order cancelled successfully', 'info');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Could not cancel order'), 'error');
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return <div className="container" style={{ padding: '4rem 0', textAlign: 'center' }}>Loading order tracking...</div>;
  }

  if (error || !order) {
    return (
      <div className="container" style={{ padding: '4rem 0', textAlign: 'center' }}>
        <h2>{error || 'Order not found'}</h2>
        <Link to="/orders" className="btn btn-primary" style={{ marginTop: '1rem' }}>Back to My Orders</Link>
      </div>
    );
  }

  const currentIdx = TIMELINE_FLOW.indexOf(order.status);
  const canCancel = order.status === 'PENDING' || order.status === 'CONFIRMED';

  return (
    <div className="container" style={{ paddingTop: '2rem' }}>
      <div style={{ marginBottom: '1.25rem' }}>
        <Link to="/orders" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontWeight: 600, color: 'var(--primary)', fontSize: '0.9rem' }}>
          <ArrowLeft size={16} /> Back to My Orders
        </Link>
      </div>

      <div className="card" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <h1 style={{ fontSize: '1.6rem', fontWeight: 800 }}>{order.orderNumber}</h1>
              <span className={getOrderStatusBadgeClass(order.status)}>{order.status}</span>
            </div>
            <p style={{ margin: '0.3rem 0 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              Placed on {formatDateTime(order.createdAt)}
              {order.trackingNumber && ` · Tracking #: ${order.trackingNumber}`}
            </p>
          </div>

          {canCancel && (
            <button
              type="button"
              className="btn btn-danger btn-sm"
              disabled={cancelling}
              onClick={handleCancelOrder}
            >
              <XCircle size={15} />
              <span>{cancelling ? 'Cancelling...' : 'Cancel Order'}</span>
            </button>
          )}
        </div>

        {order.status === 'CANCELLED' ? (
          <div style={{ marginTop: '1.25rem', padding: '1rem', borderRadius: 'var(--radius-sm)', background: 'var(--danger-soft)', color: 'var(--danger)', fontWeight: 600 }}>
            This order has been cancelled and any reserved inventory has been restored.
          </div>
        ) : (
          <div className="timeline-steps">
            {TIMELINE_FLOW.map((step, idx) => {
              const isDone = idx < currentIdx || order.status === 'DELIVERED';
              const isCurrent = idx === currentIdx && order.status !== 'DELIVERED';
              return (
                <div key={step} className={`timeline-step ${isDone ? 'done' : ''} ${isCurrent ? 'current' : ''}`}>
                  <div className="timeline-dot">
                    {isDone ? <Check size={16} /> : idx + 1}
                  </div>
                  <div style={{ fontSize: '0.82rem', fontWeight: 700 }}>{step}</div>
                </div>
              );
            })}
          </div>
        )}

        {order.statusHistory?.length > 0 && (
          <div style={{ marginTop: '1.25rem', paddingTop: '1rem', borderTop: '1px solid var(--border)' }}>
            <strong style={{ fontSize: '0.9rem', display: 'block', marginBottom: '0.6rem' }}>Tracking Updates</strong>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {order.statusHistory.map((h, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                  <span>
                    <strong style={{ color: 'var(--text)' }}>{h.status}</strong> — {h.note}
                  </span>
                  <span style={{ color: 'var(--text-muted)' }}>{formatDateTime(h.changedAt)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem', alignItems: 'start' }}>
        <div className="card" style={{ padding: '1.5rem' }}>
          <h2 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Package size={18} color="var(--primary)" /> Items Ordered
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            {order.items.map((item) => (
              <div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', paddingBottom: '0.85rem', borderBottom: '1px solid var(--border)' }}>
                <img
                  src={item.productImageUrl || ''}
                  alt={item.productName}
                  style={{ width: 64, height: 52, objectFit: 'cover', borderRadius: 'var(--radius-sm)', background: 'var(--surface-muted)' }}
                  onError={handleImageError}
                />
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{item.productName}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    SKU: {item.productSku} · {item.quantity} × {formatCurrency(item.unitPrice)}
                  </div>
                </div>
                <strong>{formatCurrency(item.lineTotal)}</strong>
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div className="card" style={{ padding: '1.5rem' }}>
            <h2 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <MapPin size={18} color="var(--primary)" /> Delivery &amp; Payment
            </h2>
            <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
              <strong style={{ color: 'var(--text)' }}>{order.shippingName}</strong>
              <span>{order.shippingAddress}</span>
              <span>{order.shippingCity}, {order.shippingPostalCode}</span>
              <span>Phone: {order.shippingPhone}</span>
              <span style={{ marginTop: '0.4rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                <CreditCard size={15} /> {order.paymentMethod} ({order.paymentStatus})
              </span>
              {order.razorpayPaymentId && (
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontFamily: 'monospace' }}>
                  Payment ID: {order.razorpayPaymentId}
                </span>
              )}
              {order.trackingNumber && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: 'var(--primary)', fontWeight: 600 }}>
                  <Truck size={15} /> Tracking: {order.trackingNumber}
                </span>
              )}
            </div>
          </div>

          <div className="card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.92rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Subtotal</span>
              <strong>{formatCurrency(order.subtotal)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Shipping</span>
              <strong>{Number(order.shippingFee) === 0 ? 'FREE' : formatCurrency(order.shippingFee)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Tax</span>
              <strong>{formatCurrency(order.taxAmount)}</strong>
            </div>
            <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '0.25rem 0' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.15rem' }}>
              <strong>Total Paid</strong>
              <strong>{formatCurrency(order.totalAmount)}</strong>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
