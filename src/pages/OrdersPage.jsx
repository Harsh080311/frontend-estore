import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Package, Search, ArrowRight, Truck } from 'lucide-react';
import api, { extractErrorMessage } from '../api/axiosClient';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatDateTime, getOrderStatusBadgeClass } from '../utils/formatters';

export default function OrdersPage() {
  const [ordersData, setOrdersData] = useState({ content: [], page: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [trackCode, setTrackCode] = useState('');
  const navigate = useNavigate();
  const { showToast } = useToast();

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const { data } = await api.get('/orders', { params: { page: 0, size: 20 } });
        if (active) setOrdersData(data);
      } catch (err) {
        if (active) showToast(extractErrorMessage(err, 'Failed to load orders'), 'error');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [showToast]);

  const handleTrackLookup = (e) => {
    e.preventDefault();
    const code = trackCode.trim();
    if (!code) return;
    navigate(`/orders/${encodeURIComponent(code)}`);
  };

  return (
    <div className="container" style={{ paddingTop: '2rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.85rem', fontWeight: 800 }}>My Orders &amp; Purchase Tracking</h1>
          <p style={{ margin: '0.2rem 0 0', color: 'var(--text-muted)' }}>
            View order status timelines, tracking codes, and purchase receipts
          </p>
        </div>

        <form onSubmit={handleTrackLookup} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              type="text"
              className="form-input"
              style={{ paddingLeft: '2rem', minWidth: 220 }}
              placeholder="Track order # (e.g. ORD-...)"
              value={trackCode}
              onChange={(e) => setTrackCode(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-primary btn-sm">Track</button>
        </form>
      </div>

      {loading ? (
        <div className="card" style={{ padding: '3rem', textAlign: 'center' }}>Loading your orders...</div>
      ) : ordersData.content.length === 0 ? (
        <div className="card" style={{ padding: '4rem 1.5rem', textAlign: 'center' }}>
          <Package size={44} color="var(--text-muted)" style={{ margin: '0 auto 1rem' }} />
          <h2 style={{ marginBottom: '0.5rem' }}>No orders yet</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
            Once you complete checkout, your purchases and live delivery timelines will appear here.
          </p>
          <Link to="/shop" className="btn btn-primary">Explore Store</Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {ordersData.content.map((order) => (
            <div key={order.id} className="card" style={{ padding: '1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', paddingBottom: '0.85rem', borderBottom: '1px solid var(--border)' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
                    <strong style={{ fontSize: '1.05rem' }}>{order.orderNumber}</strong>
                    <span className={getOrderStatusBadgeClass(order.status)}>{order.status}</span>
                    {order.trackingNumber && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.82rem', color: 'var(--primary)', fontWeight: 600 }}>
                        <Truck size={14} /> {order.trackingNumber}
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                    Placed on {formatDateTime(order.createdAt)} · {order.items.length} {order.items.length === 1 ? 'item' : 'items'}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Total</div>
                    <strong style={{ fontSize: '1.1rem' }}>{formatCurrency(order.totalAmount)}</strong>
                  </div>
                  <Link to={`/orders/${order.orderNumber}`} className="btn btn-secondary btn-sm">
                    <span>Track &amp; Details</span>
                    <ArrowRight size={14} />
                  </Link>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', paddingTop: '0.85rem' }}>
                {order.items.slice(0, 4).map((item) => (
                  <div key={item.id} style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', background: 'var(--surface-muted)', padding: '0.35rem 0.7rem', borderRadius: 'var(--radius-sm)' }}>
                    {item.productName} × {item.quantity}
                  </div>
                ))}
                {order.items.length > 4 && (
                  <div style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                    +{order.items.length - 4} more
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
