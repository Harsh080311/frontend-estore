import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CreditCard,
  Truck,
  Lock,
  CheckCircle2,
  ShieldCheck,
  Smartphone,
  Building2,
  X
} from 'lucide-react';
import api, { extractErrorMessage } from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency } from '../utils/formatters';

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(true));
      existing.addEventListener('error', () => resolve(false));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function CheckoutPage() {
  const { user } = useAuth();
  const { cart, refreshCart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    shippingName: '',
    shippingPhone: '',
    shippingAddress: '',
    shippingCity: '',
    shippingPostalCode: '',
    paymentMethod: 'RAZORPAY',
    notes: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Razorpay Test-Mode Simulator Modal (used when Razorpay API returns Access Denied or keys are unset)
  const [simOrder, setSimOrder] = useState(null);
  const [simMethod, setSimMethod] = useState('UPI (success@razorpay)');
  const [simProcessing, setSimProcessing] = useState(false);

  useEffect(() => {
    if (user) {
      setForm((prev) => ({
        ...prev,
        shippingName: prev.shippingName || user.fullName || '',
        shippingPhone: prev.shippingPhone || user.phone || '',
        shippingAddress: prev.shippingAddress || user.address || '',
        shippingCity: prev.shippingCity || user.city || '',
        shippingPostalCode: prev.shippingPostalCode || user.postalCode || ''
      }));
    }
  }, [user]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const { data: rzpOrder } = await api.post('/payments/razorpay/create-order', form);

      if (rzpOrder.simulatedMode) {
        setSimOrder(rzpOrder);
        setSubmitting(false);
        return;
      }

      const scriptReady = await loadRazorpayScript();
      if (!scriptReady || !window.Razorpay) {
        throw new Error('Could not load Razorpay Checkout SDK. Please check your internet connection.');
      }

      const options = {
        key: rzpOrder.keyId,
        amount: rzpOrder.amountPaise,
        currency: rzpOrder.currency,
        name: 'E Store',
        description: `Order ${rzpOrder.orderNumber}`,
        order_id: rzpOrder.razorpayOrderId,
        prefill: {
          name: rzpOrder.customerName,
          email: rzpOrder.customerEmail,
          contact: rzpOrder.customerPhone
        },
        theme: {
          color: '#4f46e5'
        },
        handler: async (response) => {
          try {
            const { data: verifiedOrder } = await api.post('/payments/razorpay/verify', {
              orderNumber: rzpOrder.orderNumber,
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature
            });
            await refreshCart();
            showToast(`Payment verified! Order ${verifiedOrder.orderNumber} confirmed.`, 'success');
            navigate(`/orders/${verifiedOrder.orderNumber}`);
          } catch (verifyErr) {
            const msg = extractErrorMessage(verifyErr, 'Payment verification failed');
            setError(msg);
            showToast(msg, 'error');
            setSubmitting(false);
          }
        },
        modal: {
          ondismiss: async () => {
            try {
              await api.post(`/payments/razorpay/cancel/${encodeURIComponent(rzpOrder.orderNumber)}`, {
                reason: 'Customer closed Razorpay checkout window'
              });
            } catch {
              // ignore cleanup errors
            } finally {
              setSubmitting(false);
              showToast('Payment cancelled. Your cart items are still saved.', 'info');
            }
          }
        }
      };

      const razorpayInstance = new window.Razorpay(options);
      razorpayInstance.on('payment.failed', async (response) => {
        try {
          await api.post(`/payments/razorpay/cancel/${encodeURIComponent(rzpOrder.orderNumber)}`, {
            reason: response?.error?.description || 'Razorpay payment failed'
          });
        } catch {
          // ignore cleanup errors
        } finally {
          const msg = response?.error?.description || 'Payment failed. Please try again.';
          setError(msg);
          showToast(msg, 'error');
          setSubmitting(false);
        }
      });

      razorpayInstance.open();
    } catch (err) {
      const msg = extractErrorMessage(err, 'Could not initiate Razorpay checkout');
      setError(msg);
      showToast(msg, 'error');
      setSubmitting(false);
    }
  };

  const handleSimulatedSuccess = async () => {
    if (!simOrder) return;
    setSimProcessing(true);
    try {
      const { data: confirmedOrder } = await api.post(
        `/payments/razorpay/simulate-complete/${encodeURIComponent(simOrder.orderNumber)}`,
        { method: simMethod }
      );
      setSimOrder(null);
      await refreshCart();
      showToast(`Test payment verified! Order ${confirmedOrder.orderNumber} confirmed.`, 'success');
      navigate(`/orders/${confirmedOrder.orderNumber}`);
    } catch (err) {
      const msg = extractErrorMessage(err, 'Simulated payment failed');
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setSimProcessing(false);
    }
  };

  const handleSimulatedCancel = async (reason) => {
    if (!simOrder) return;
    setSimProcessing(true);
    try {
      await api.post(`/payments/razorpay/cancel/${encodeURIComponent(simOrder.orderNumber)}`, {
        reason: reason || 'Customer cancelled Razorpay test checkout'
      });
    } catch {
      // ignore
    } finally {
      setSimOrder(null);
      setSimProcessing(false);
      showToast('Payment cancelled. Stock released and cart preserved.', 'info');
    }
  };

  if (cart.items.length === 0) {
    return (
      <div className="container" style={{ padding: '4rem 0', textAlign: 'center' }}>
        <h2>Your cart is empty</h2>
        <p style={{ color: 'var(--text-muted)' }}>Add products before checking out.</p>
        <Link to="/shop" className="btn btn-primary" style={{ marginTop: '0.75rem' }}>Browse Shop</Link>
      </div>
    );
  }

  return (
    <div className="container" style={{ paddingTop: '2rem' }}>
      <h1 style={{ fontSize: '1.85rem', fontWeight: 800, marginBottom: '1.5rem' }}>Checkout</h1>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.75rem', alignItems: 'start' }}>
        <form onSubmit={handleSubmit} className="card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Truck size={19} color="var(--primary)" /> Shipping Information
          </h2>

          {error && (
            <div style={{ padding: '0.75rem', borderRadius: 'var(--radius-sm)', background: 'var(--danger-soft)', color: 'var(--danger)', fontSize: '0.88rem', fontWeight: 600 }}>
              {error}
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Full Name *</label>
              <input className="form-input" name="shippingName" required value={form.shippingName} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label className="form-label">Phone Number *</label>
              <input className="form-input" name="shippingPhone" required value={form.shippingPhone} onChange={handleChange} placeholder="+91 98201 23456" />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Street Address *</label>
            <input className="form-input" name="shippingAddress" required value={form.shippingAddress} onChange={handleChange} placeholder="42 MG Road, Apt 5B" />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">City *</label>
              <input className="form-input" name="shippingCity" required value={form.shippingCity} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label className="form-label">Postal / PIN Code *</label>
              <input className="form-input" name="shippingPostalCode" required value={form.shippingPostalCode} onChange={handleChange} />
            </div>
          </div>

          <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '0.25rem 0' }} />

          <h2 style={{ fontSize: '1.2rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <CreditCard size={19} color="var(--primary)" /> Payment Gateway
          </h2>

          <div
            style={{
              border: '2px solid var(--primary)',
              background: 'var(--primary-soft)',
              borderRadius: 'var(--radius-sm)',
              padding: '0.95rem 1rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '0.75rem'
            }}
          >
            <div>
              <div style={{ fontWeight: 800, fontSize: '0.95rem', color: 'var(--text)' }}>
                Razorpay Secure Checkout
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                Pay via UPI, Credit/Debit Cards, NetBanking, or Wallets
              </div>
            </div>
            <span className="badge badge-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
              <ShieldCheck size={13} /> Razorpay
            </span>
          </div>

          <div className="form-group">
            <label className="form-label">Delivery Notes (Optional)</label>
            <textarea className="form-textarea" rows={2} name="notes" value={form.notes} onChange={handleChange} placeholder="Landmark, delivery instructions..." />
          </div>

          <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
            <Lock size={17} />
            <span>{submitting ? 'Opening Razorpay...' : `Pay with Razorpay · ${formatCurrency(cart.estimatedTotal)}`}</span>
          </button>
        </form>

        <aside className="card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Order Items ({cart.totalItems})</h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxHeight: 320, overflowY: 'auto' }}>
            {cart.items.map((item) => (
              <div key={item.productId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', fontSize: '0.9rem' }}>
                <div>
                  <div style={{ fontWeight: 600 }}>{item.productName}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    Qty {item.quantity} × {formatCurrency(item.unitPrice)}
                  </div>
                </div>
                <strong>{formatCurrency(item.lineTotal)}</strong>
              </div>
            ))}
          </div>

          <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: 0 }} />

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem', fontSize: '0.92rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Subtotal</span>
              <strong>{formatCurrency(cart.subtotal)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Shipping</span>
              <strong>{Number(cart.estimatedShipping) === 0 ? 'FREE' : formatCurrency(cart.estimatedShipping)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>GST (18%)</span>
              <strong>{formatCurrency(cart.estimatedTax)}</strong>
            </div>
            <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '0.25rem 0' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.15rem' }}>
              <strong>Total</strong>
              <strong>{formatCurrency(cart.estimatedTotal)}</strong>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.82rem', color: 'var(--success)', fontWeight: 600 }}>
            <CheckCircle2 size={15} /> Verified server-side via Razorpay HMAC-SHA256
          </div>
        </aside>
      </div>

      {simOrder && (
        <div className="modal-backdrop">
          <div className="modal-panel" style={{ maxWidth: 460, padding: 0, overflow: 'hidden' }}>
            <div style={{ background: 'linear-gradient(135deg, #1e1b4b, #4f46e5)', color: '#fff', padding: '1.15rem 1.35rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#c7d2fe', fontWeight: 700 }}>
                  Razorpay Test Mode Simulator
                </div>
                <div style={{ fontSize: '1.15rem', fontWeight: 800 }}>E Store · {formatCurrency(simOrder.amountPaise / 100)}</div>
              </div>
              <button
                type="button"
                onClick={() => handleSimulatedCancel('Customer closed Razorpay simulator')}
                disabled={simProcessing}
                style={{ background: 'rgba(255,255,255,0.14)', border: 'none', color: '#fff', borderRadius: 8, padding: '0.35rem', cursor: 'pointer' }}
                aria-label="Close payment modal"
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ padding: '1.25rem 1.35rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ padding: '0.65rem 0.85rem', borderRadius: 'var(--radius-sm)', background: 'var(--warning-soft)', color: '#92400e', fontSize: '0.79rem', lineHeight: 1.4 }}>
                <strong>Notice:</strong> {simOrder.fallbackReason}
              </div>

              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                Order: <strong>{simOrder.orderNumber}</strong> · Ref: <code>{simOrder.razorpayOrderId}</code>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                <span className="form-label">Select Test Payment Method</span>
                {[
                  { label: 'UPI (success@razorpay)', icon: Smartphone },
                  { label: 'Test Visa Card (4111 •••• 1111)', icon: CreditCard },
                  { label: 'NetBanking (HDFC / ICICI Test)', icon: Building2 }
                ].map(({ label, icon: Icon }) => (
                  <label
                    key={label}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.6rem',
                      padding: '0.7rem 0.85rem',
                      borderRadius: 'var(--radius-sm)',
                      border: `2px solid ${simMethod === label ? 'var(--primary)' : 'var(--border)'}`,
                      background: simMethod === label ? 'var(--primary-soft)' : 'var(--surface)',
                      cursor: 'pointer',
                      fontSize: '0.88rem',
                      fontWeight: 600
                    }}
                  >
                    <input
                      type="radio"
                      name="simMethod"
                      checked={simMethod === label}
                      onChange={() => setSimMethod(label)}
                    />
                    <Icon size={16} color="var(--primary)" />
                    <span>{label}</span>
                  </label>
                ))}
              </div>

              <div style={{ display: 'flex', gap: '0.65rem', marginTop: '0.25rem' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ flex: 1 }}
                  disabled={simProcessing}
                  onClick={() => handleSimulatedCancel('Simulated payment failure')}
                >
                  Simulate Failure
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ flex: 2 }}
                  disabled={simProcessing}
                  onClick={handleSimulatedSuccess}
                >
                  <ShieldCheck size={16} />
                  <span>{simProcessing ? 'Verifying...' : `Pay ${formatCurrency(simOrder.amountPaise / 100)}`}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
