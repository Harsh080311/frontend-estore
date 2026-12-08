import { Link, useNavigate } from 'react-router-dom';
import { Trash2, Minus, Plus, ShoppingBag, ArrowRight } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, handleImageError } from '../utils/formatters';

export default function CartPage() {
  const { cart, cartLoading, updateQuantity, removeFromCart, clearCart } = useCart();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const freeShippingRemaining = Math.max(0, 2500 - Number(cart.subtotal || 0));

  if (cartLoading) {
    return <div className="container" style={{ padding: '4rem 0', textAlign: 'center' }}>Loading your cart...</div>;
  }

  return (
    <div className="container" style={{ paddingTop: '2rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.85rem', fontWeight: 800 }}>Shopping Cart</h1>
          <p style={{ margin: '0.2rem 0 0', color: 'var(--text-muted)' }}>
            {cart.totalItems} {cart.totalItems === 1 ? 'item' : 'items'} in your bag
          </p>
        </div>
        {cart.items.length > 0 && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={clearCart}>
            Clear Cart
          </button>
        )}
      </div>

      {cart.items.length === 0 ? (
        <div className="card" style={{ padding: '4rem 1.5rem', textAlign: 'center' }}>
          <ShoppingBag size={46} color="var(--text-muted)" style={{ margin: '0 auto 1rem' }} />
          <h2 style={{ marginBottom: '0.5rem' }}>Your cart is empty</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
            Explore our latest electronics, audio, and workspace essentials.
          </p>
          <Link to="/shop" className="btn btn-primary">
            Start Shopping <ArrowRight size={16} />
          </Link>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.75rem', alignItems: 'start' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem', gridColumn: 'span 1' }}>
            {cart.items.map((item) => (
              <div
                key={item.productId}
                className="card"
                style={{ padding: '1rem', display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}
              >
                <Link to={`/products/${item.productId}`} style={{ width: 92, height: 74, borderRadius: 'var(--radius-sm)', overflow: 'hidden', background: 'var(--surface-muted)', flexShrink: 0 }}>
                  <img
                    src={item.imageUrl || ''}
                    alt={item.productName}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    onError={handleImageError}
                  />
                </Link>

                <div style={{ flex: '1 1 200px' }}>
                  <Link to={`/products/${item.productId}`} style={{ fontWeight: 700, fontSize: '1rem' }}>
                    {item.productName}
                  </Link>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    {item.brand || 'E Store'} · {formatCurrency(item.unitPrice)} each
                  </div>
                </div>

                <div style={{ display: 'inline-flex', alignItems: 'center', border: '1px solid var(--border-strong)', borderRadius: 'var(--radius-sm)' }}>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                    aria-label="Decrease quantity"
                  >
                    <Minus size={14} />
                  </button>
                  <span style={{ minWidth: 32, textAlign: 'center', fontWeight: 700, fontSize: '0.9rem' }}>
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    disabled={item.quantity >= item.availableStock}
                    onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                    aria-label="Increase quantity"
                  >
                    <Plus size={14} />
                  </button>
                </div>

                <div style={{ minWidth: 90, textAlign: 'right', fontWeight: 800 }}>
                  {formatCurrency(item.lineTotal)}
                </div>

                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => removeFromCart(item.productId)}
                  aria-label="Remove item"
                  style={{ color: 'var(--danger)' }}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>

          <aside className="card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 800 }}>Order Summary</h2>

            <div style={{ padding: '0.75rem', borderRadius: 'var(--radius-sm)', background: freeShippingRemaining === 0 ? 'var(--success-soft)' : 'var(--primary-soft)', fontSize: '0.84rem', fontWeight: 600, color: freeShippingRemaining === 0 ? 'var(--success)' : 'var(--primary)' }}>
              {freeShippingRemaining === 0
                ? 'You unlocked FREE standard shipping!'
                : `Add ${formatCurrency(freeShippingRemaining)} more for free shipping`}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', fontSize: '0.94rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Subtotal</span>
                <strong>{formatCurrency(cart.subtotal)}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Estimated Shipping</span>
                <strong>{Number(cart.estimatedShipping) === 0 ? 'FREE' : formatCurrency(cart.estimatedShipping)}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Estimated GST (18%)</span>
                <strong>{formatCurrency(cart.estimatedTax)}</strong>
              </div>
              <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '0.35rem 0' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.15rem' }}>
                <strong>Estimated Total</strong>
                <strong>{formatCurrency(cart.estimatedTotal)}</strong>
              </div>
            </div>

            <button
              type="button"
              className="btn btn-primary btn-lg"
              onClick={() => navigate(isAuthenticated ? '/checkout' : '/login?redirect=/checkout')}
            >
              <span>{isAuthenticated ? 'Proceed to Checkout' : 'Sign in to Checkout'}</span>
              <ArrowRight size={17} />
            </button>
          </aside>
        </div>
      )}
    </div>
  );
}
