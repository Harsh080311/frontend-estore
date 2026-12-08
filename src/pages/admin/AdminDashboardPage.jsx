import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  DollarSign,
  ShoppingBag,
  Users,
  Package,
  AlertTriangle,
  ArrowRight
} from 'lucide-react';
import api, { extractErrorMessage } from '../../api/axiosClient';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, formatDate, getOrderStatusBadgeClass } from '../../utils/formatters';

export default function AdminDashboardPage() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const { data } = await api.get('/admin/dashboard');
        if (active) setSummary(data);
      } catch (err) {
        if (active) showToast(extractErrorMessage(err, 'Failed to load dashboard'), 'error');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [showToast]);

  if (loading) {
    return <div style={{ padding: '3rem', textAlign: 'center' }}>Loading dashboard metrics...</div>;
  }

  if (!summary) return null;

  const kpis = [
    { label: 'Total Revenue', value: formatCurrency(summary.totalRevenue), icon: DollarSign, color: '#059669', bg: '#ecfdf5' },
    { label: 'Total Orders', value: summary.totalOrders, icon: ShoppingBag, color: '#4f46e5', bg: '#eef2ff' },
    { label: 'Customers', value: summary.totalCustomers, icon: Users, color: '#0284c7', bg: '#e0f2fe' },
    { label: 'Active Products', value: `${summary.totalProducts} (${summary.totalCategories} cats)`, icon: Package, color: '#7c3aed', bg: '#f3e8ff' },
    { label: 'Low Stock Alerts', value: summary.lowStockCount, icon: AlertTriangle, color: '#d97706', bg: '#fffbeb' }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div>
        <h1 style={{ fontSize: '1.65rem', fontWeight: 800 }}>Dashboard Overview</h1>
        <p style={{ margin: '0.2rem 0 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          Real-time store metrics from your MySQL database
        </p>
      </div>

      <div className="kpi-grid">
        {kpis.map(({ label, value, icon: Icon, color, bg }) => (
          <div key={label} className="card kpi-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)' }}>{label}</span>
              <span style={{ width: 34, height: 34, borderRadius: 10, background: bg, color, display: 'grid', placeItems: 'center' }}>
                <Icon size={17} />
              </span>
            </div>
            <strong style={{ fontSize: '1.45rem', fontWeight: 800 }}>{value}</strong>
          </div>
        ))}
      </div>

      <div className="card" style={{ padding: '1.25rem' }}>
        <h2 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '0.9rem' }}>Orders by Status</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '0.75rem' }}>
          {Object.entries(summary.ordersByStatus || {}).map(([status, count]) => (
            <div key={status} style={{ padding: '0.75rem', borderRadius: 'var(--radius-sm)', background: 'var(--surface-muted)', textAlign: 'center' }}>
              <div className={getOrderStatusBadgeClass(status)} style={{ marginBottom: '0.35rem' }}>{status}</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800 }}>{count}</div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '1.5rem', alignItems: 'start' }}>
        <div className="card" style={{ overflow: 'hidden' }}>
          <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Recent Orders</h2>
            <Link to="/admin/orders" className="btn btn-ghost btn-sm">
              Manage all <ArrowRight size={14} />
            </Link>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Customer</th>
                  <th>Status</th>
                  <th>Total</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {(summary.recentOrders || []).map((o) => (
                  <tr key={o.id}>
                    <td><strong>{o.orderNumber}</strong></td>
                    <td>{o.customerName}</td>
                    <td><span className={getOrderStatusBadgeClass(o.status)}>{o.status}</span></td>
                    <td><strong>{formatCurrency(o.totalAmount)}</strong></td>
                    <td style={{ color: 'var(--text-muted)' }}>{formatDate(o.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card" style={{ overflow: 'hidden' }}>
          <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Low Stock Products (≤ 10)</h2>
            <Link to="/admin/products" className="btn btn-ghost btn-sm">
              Inventory <ArrowRight size={14} />
            </Link>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>SKU</th>
                  <th>Stock</th>
                </tr>
              </thead>
              <tbody>
                {(summary.lowStockProducts || []).length === 0 ? (
                  <tr>
                    <td colSpan={3} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                      All active products are well stocked!
                    </td>
                  </tr>
                ) : (
                  summary.lowStockProducts.map((p) => (
                    <tr key={p.id}>
                      <td><strong>{p.name}</strong></td>
                      <td style={{ color: 'var(--text-muted)' }}>{p.sku}</td>
                      <td>
                        <span className={`badge ${p.stockQuantity <= 3 ? 'badge-danger' : 'badge-warning'}`}>
                          {p.stockQuantity} left
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
