import { Link } from 'react-router-dom';
import { ShoppingBag, ShieldCheck, Truck, RotateCcw } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '2rem',
            paddingBottom: '2rem',
            borderBottom: '1px solid rgba(255,255,255,0.1)'
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', color: '#fff', fontWeight: 800, fontSize: '1.15rem', marginBottom: '0.75rem' }}>
              <ShoppingBag size={20} color="#818cf8" />
              <span>E Store</span>
            </div>
            <p style={{ fontSize: '0.88rem', color: '#94a3b8', margin: 0 }}>
              Curated audio, wearables, workspace tools, and smart essentials backed by Spring Boot &amp; MySQL.
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', fontSize: '0.88rem' }}>
            <strong style={{ color: '#fff', marginBottom: '0.25rem' }}>Shop</strong>
            <Link to="/shop">All Products</Link>
            <Link to="/shop?featured=true">Featured Collection</Link>
            <Link to="/cart">Shopping Cart</Link>
            <Link to="/orders">Track Orders</Link>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem', fontSize: '0.86rem', color: '#94a3b8' }}>
            <strong style={{ color: '#fff', marginBottom: '0.15rem' }}>Store Guarantees</strong>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Truck size={15} color="#38bdf8" /> Free shipping over ₹2,500
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <ShieldCheck size={15} color="#34d399" /> Razorpay-secured checkout
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <RotateCcw size={15} color="#a78bfa" /> 30-day easy returns
            </span>
          </div>
        </div>
        <div style={{ paddingTop: '1.25rem', fontSize: '0.82rem', color: '#64748b', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
          <span>© {new Date().getFullYear()} E Store. All rights reserved.</span>
          <span>React + Spring Boot + MySQL Full-Stack Platform</span>
        </div>
      </div>
    </footer>
  );
}
