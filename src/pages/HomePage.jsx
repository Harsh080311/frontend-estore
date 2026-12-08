import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles, Truck, ShieldCheck, Headphones, Layers } from 'lucide-react';
import api from '../api/axiosClient';
import ProductCard from '../components/ProductCard';
import { handleImageError } from '../utils/formatters';

export default function HomePage() {
  const [categories, setCategories] = useState([]);
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [newArrivals, setNewArrivals] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadStorefront() {
      try {
        const [catRes, featRes, newestRes] = await Promise.all([
          api.get('/categories'),
          api.get('/products', { params: { featured: true, size: 8 } }),
          api.get('/products', { params: { sort: 'newest', size: 4 } })
        ]);
        if (!active) return;
        setCategories(catRes.data || []);
        setFeaturedProducts(featRes.data?.content || []);
        setNewArrivals(newestRes.data?.content || []);
      } catch {
        // Storefront handles empty state gracefully
      } finally {
        if (active) setLoading(false);
      }
    }
    loadStorefront();
    return () => { active = false; };
  }, []);

  return (
    <div>
      <section className="hero-section">
        <div className="container hero-grid">
          <div>
            <span className="hero-eyebrow">
              <Sparkles size={14} /> New Winter Collection 2026
            </span>
            <h1 className="hero-title">
              Elevated gear for work, sound, and everyday carry.
            </h1>
            <p className="hero-subtitle">
              Discover precision-crafted audio, wearables, optics, and workspace hardware—backed by real-time inventory, instant cart sync, and live order tracking.
            </p>
            <div style={{ display: 'flex', gap: '0.85rem', flexWrap: 'wrap' }}>
              <Link to="/shop" className="btn btn-primary btn-lg">
                <span>Browse Catalog</span>
                <ArrowRight size={18} />
              </Link>
              <Link
                to="/shop?featured=true"
                className="btn btn-lg"
                style={{ background: 'rgba(255,255,255,0.12)', color: '#fff', borderColor: 'rgba(255,255,255,0.22)' }}
              >
                Featured Picks
              </Link>
            </div>
          </div>

          <div className="hero-stats">
            <div className="hero-stat-card">
              <Truck size={22} color="#38bdf8" style={{ marginBottom: '0.5rem' }} />
              <div style={{ fontWeight: 700, fontSize: '1.05rem' }}>Free Shipping</div>
              <div style={{ fontSize: '0.82rem', color: '#cbd5e1' }}>On all orders ₹2,500+</div>
            </div>
            <div className="hero-stat-card">
              <ShieldCheck size={22} color="#34d399" style={{ marginBottom: '0.5rem' }} />
              <div style={{ fontWeight: 700, fontSize: '1.05rem' }}>Secure Checkout</div>
              <div style={{ fontSize: '0.82rem', color: '#cbd5e1' }}>JWT-protected orders</div>
            </div>
            <div className="hero-stat-card">
              <Headphones size={22} color="#c084fc" style={{ marginBottom: '0.5rem' }} />
              <div style={{ fontWeight: 700, fontSize: '1.05rem' }}>Live Tracking</div>
              <div style={{ fontSize: '0.82rem', color: '#cbd5e1' }}>Real-time fulfillment</div>
            </div>
          </div>
        </div>
      </section>

      <section className="container" style={{ marginTop: '2.75rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
          <div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 800 }}>Shop by Category</h2>
            <p style={{ margin: '0.2rem 0 0', color: 'var(--text-muted)', fontSize: '0.92rem' }}>
              Explore curated departments across our catalog
            </p>
          </div>
          <Link to="/shop" className="btn btn-ghost btn-sm">
            View all <ArrowRight size={15} />
          </Link>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(185px, 1fr))', gap: '1rem' }}>
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/shop?category=${encodeURIComponent(cat.slug)}`}
              className="card"
              style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column', transition: 'transform 0.16s' }}
            >
              <div style={{ aspectRatio: '16 / 10', background: 'var(--surface-muted)', overflow: 'hidden' }}>
                <img
                  src={cat.imageUrl || ''}
                  alt={cat.name}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  onError={handleImageError}
                />
              </div>
              <div style={{ padding: '0.85rem 1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{cat.name}</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    {cat.productCount} {cat.productCount === 1 ? 'item' : 'items'}
                  </div>
                </div>
                <Layers size={16} color="var(--primary)" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="container" style={{ marginTop: '3.25rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
          <div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 800 }}>Featured Products</h2>
            <p style={{ margin: '0.2rem 0 0', color: 'var(--text-muted)', fontSize: '0.92rem' }}>
              Hand-picked bestsellers ready to ship
            </p>
          </div>
          <Link to="/shop?featured=true" className="btn btn-secondary btn-sm">
            Shop featured
          </Link>
        </div>

        {loading ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>Loading products...</div>
        ) : featuredProducts.length === 0 ? (
          <div className="card" style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            No featured products available yet.
          </div>
        ) : (
          <div className="product-grid">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {newArrivals.length > 0 && (
        <section className="container" style={{ marginTop: '3.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <div>
              <h2 style={{ fontSize: '1.5rem', fontWeight: 800 }}>New Arrivals</h2>
              <p style={{ margin: '0.2rem 0 0', color: 'var(--text-muted)', fontSize: '0.92rem' }}>
                Freshly added to our MySQL-backed inventory
              </p>
            </div>
            <Link to="/shop?sort=newest" className="btn btn-ghost btn-sm">
              See newest <ArrowRight size={15} />
            </Link>
          </div>
          <div className="product-grid">
            {newArrivals.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
