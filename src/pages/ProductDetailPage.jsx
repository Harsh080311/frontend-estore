import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ShoppingCart, Zap, ShieldCheck, Truck, Check, Minus, Plus } from 'lucide-react';
import api, { extractErrorMessage } from '../api/axiosClient';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency, handleImageError } from '../utils/formatters';

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { showToast } = useToast();

  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const { data } = await api.get(`/products/${id}`);
        if (active) {
          setProduct(data);
          setQuantity(1);
        }
      } catch (err) {
        if (active) setError(extractErrorMessage(err, 'Product not found'));
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [id]);

  if (loading) {
    return <div className="container" style={{ padding: '4rem 0', textAlign: 'center' }}>Loading product details...</div>;
  }

  if (error || !product) {
    return (
      <div className="container" style={{ padding: '4rem 0', textAlign: 'center' }}>
        <h2>{error || 'Product not found'}</h2>
        <Link to="/shop" className="btn btn-primary" style={{ marginTop: '1rem' }}>
          Return to Catalog
        </Link>
      </div>
    );
  }

  const outOfStock = product.stockQuantity <= 0;
  const hasDiscount = product.compareAtPrice && Number(product.compareAtPrice) > Number(product.price);

  const handleBuyNow = async () => {
    await addToCart(product, quantity);
    navigate('/cart');
  };

  return (
    <div className="container" style={{ paddingTop: '2rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
        <Link to="/shop" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontWeight: 600, color: 'var(--primary)' }}>
          <ArrowLeft size={15} /> Back to Shop
        </Link>
        <span>/</span>
        <Link to={`/shop?category=${encodeURIComponent(product.categorySlug)}`}>{product.categoryName}</Link>
        <span>/</span>
        <span>{product.name}</span>
      </div>

      <div className="card" style={{ padding: '2rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '2.5rem', alignItems: 'start' }}>
        <div style={{ borderRadius: 'var(--radius-md)', overflow: 'hidden', background: 'var(--surface-muted)', aspectRatio: '4 / 3' }}>
          <img
            src={product.imageUrl || ''}
            alt={product.name}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            onError={handleImageError}
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <span className="badge badge-primary">{product.categoryName}</span>
            {product.brand && <span className="badge badge-neutral">{product.brand}</span>}
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>SKU: {product.sku}</span>
          </div>

          <h1 style={{ fontSize: '2rem', fontWeight: 800, lineHeight: 1.15 }}>{product.name}</h1>

          <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.85rem' }}>
            <span style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text)' }}>
              {formatCurrency(product.price)}
            </span>
            {hasDiscount && (
              <span style={{ fontSize: '1.15rem', color: 'var(--text-muted)', textDecoration: 'line-through' }}>
                {formatCurrency(product.compareAtPrice)}
              </span>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {outOfStock ? (
              <span className="badge badge-danger">Out of Stock</span>
            ) : (
              <span className="badge badge-success">
                <Check size={12} /> In Stock ({product.stockQuantity} units available)
              </span>
            )}
          </div>

          <p style={{ color: 'var(--text-secondary)', lineHeight: 1.65, margin: '0.25rem 0' }}>
            {product.description || 'No description provided for this item.'}
          </p>

          {!outOfStock && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap', marginTop: '0.5rem' }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', border: '1px solid var(--border-strong)', borderRadius: 'var(--radius-sm)', overflow: 'hidden' }}>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                >
                  <Minus size={15} />
                </button>
                <span style={{ minWidth: 38, textAlign: 'center', fontWeight: 700 }}>{quantity}</span>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    if (quantity >= product.stockQuantity) {
                      showToast(`Only ${product.stockQuantity} available`, 'info');
                      return;
                    }
                    setQuantity((q) => q + 1);
                  }}
                  aria-label="Increase quantity"
                >
                  <Plus size={15} />
                </button>
              </div>

              <button
                type="button"
                className="btn btn-primary btn-lg"
                onClick={() => addToCart(product, quantity)}
              >
                <ShoppingCart size={18} />
                <span>Add to Cart</span>
              </button>

              <button
                type="button"
                className="btn btn-secondary btn-lg"
                onClick={handleBuyNow}
              >
                <Zap size={18} />
                <span>Buy Now</span>
              </button>
            </div>
          )}

          <div style={{ marginTop: '1rem', paddingTop: '1.25rem', borderTop: '1px solid var(--border)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Truck size={18} color="var(--primary)" />
              <span>Free shipping on orders over ₹2,500</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <ShieldCheck size={18} color="var(--success)" />
              <span>1-year manufacturer warranty</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
