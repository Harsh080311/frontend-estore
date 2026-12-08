import { Link } from 'react-router-dom';
import { ShoppingCart, Star } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatCurrency, handleImageError } from '../utils/formatters';

export default function ProductCard({ product }) {
  const { addToCart } = useCart();
  const hasDiscount =
    product.compareAtPrice && Number(product.compareAtPrice) > Number(product.price);
  const discountPct = hasDiscount
    ? Math.round((1 - Number(product.price) / Number(product.compareAtPrice)) * 100)
    : 0;
  const outOfStock = product.stockQuantity <= 0;

  return (
    <article className="card product-card">
      <Link to={`/products/${product.id}`} className="product-image-wrap">
        <img
          src={product.imageUrl || ''}
          alt={product.name}
          loading="lazy"
          onError={handleImageError}
        />
        <div style={{ position: 'absolute', top: 10, left: 10, display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
          {product.featured && (
            <span className="badge badge-primary" style={{ background: 'rgba(79, 70, 229, 0.92)', color: '#fff' }}>
              <Star size={11} fill="currentColor" /> Featured
            </span>
          )}
          {hasDiscount && (
            <span className="badge badge-danger" style={{ background: '#dc2626', color: '#fff' }}>
              -{discountPct}%
            </span>
          )}
        </div>
        {outOfStock && (
          <span
            className="badge badge-neutral"
            style={{ position: 'absolute', bottom: 10, right: 10, background: 'rgba(15,23,42,0.85)', color: '#fff' }}
          >
            Out of stock
          </span>
        )}
      </Link>

      <div className="product-card-body">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.76rem', color: 'var(--text-muted)' }}>
          <span>{product.categoryName}</span>
          {product.brand && <span>{product.brand}</span>}
        </div>

        <Link to={`/products/${product.id}`} style={{ fontWeight: 700, fontSize: '1rem', lineHeight: 1.3 }}>
          {product.name}
        </Link>

        <div className="price-row">
          <span className="price-current">{formatCurrency(product.price)}</span>
          {hasDiscount && (
            <span className="price-compare">{formatCurrency(product.compareAtPrice)}</span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '0.5rem', gap: '0.5rem' }}>
          <span style={{ fontSize: '0.78rem', color: outOfStock ? 'var(--danger)' : 'var(--success)', fontWeight: 600 }}>
            {outOfStock ? 'Unavailable' : `${product.stockQuantity} in stock`}
          </span>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={outOfStock}
            onClick={() => addToCart(product, 1)}
          >
            <ShoppingCart size={14} />
            <span>Add</span>
          </button>
        </div>
      </div>
    </article>
  );
}
