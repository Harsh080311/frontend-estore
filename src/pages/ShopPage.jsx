import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Filter, Search, RotateCcw, ChevronLeft, ChevronRight } from 'lucide-react';
import api from '../api/axiosClient';
import ProductCard from '../components/ProductCard';

export default function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [categories, setCategories] = useState([]);
  const [productsData, setProductsData] = useState({
    content: [],
    page: 0,
    totalElements: 0,
    totalPages: 0
  });
  const [loading, setLoading] = useState(true);

  const q = searchParams.get('q') || '';
  const category = searchParams.get('category') || '';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const inStock = searchParams.get('inStock') === 'true';
  const featured = searchParams.get('featured') === 'true';
  const sort = searchParams.get('sort') || 'newest';
  const page = Number(searchParams.get('page') || 0);

  const [keywordInput, setKeywordInput] = useState(q);
  const [minPriceInput, setMinPriceInput] = useState(minPrice);
  const [maxPriceInput, setMaxPriceInput] = useState(maxPrice);

  useEffect(() => {
    setKeywordInput(q);
    setMinPriceInput(minPrice);
    setMaxPriceInput(maxPrice);
  }, [q, minPrice, maxPrice]);

  useEffect(() => {
    api.get('/categories').then((res) => setCategories(res.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    async function fetchCatalog() {
      setLoading(true);
      try {
        const params = { page, size: 9, sort };
        if (q) params.q = q;
        if (category) params.category = category;
        if (minPrice) params.minPrice = minPrice;
        if (maxPrice) params.maxPrice = maxPrice;
        if (inStock) params.inStock = true;
        if (featured) params.featured = true;

        const { data } = await api.get('/products', { params });
        if (active) setProductsData(data);
      } catch {
        if (active) setProductsData({ content: [], page: 0, totalElements: 0, totalPages: 0 });
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchCatalog();
    return () => { active = false; };
  }, [q, category, minPrice, maxPrice, inStock, featured, sort, page]);

  const updateFilter = (updates, resetPage = true) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([k, v]) => {
      if (v === '' || v === false || v == null) {
        next.delete(k);
      } else {
        next.set(k, String(v));
      }
    });
    if (resetPage) next.delete('page');
    setSearchParams(next);
  };

  const applySearchAndPrice = (e) => {
    e.preventDefault();
    updateFilter({
      q: keywordInput.trim(),
      minPrice: minPriceInput.trim(),
      maxPrice: maxPriceInput.trim()
    });
  };

  const clearAllFilters = () => {
    setKeywordInput('');
    setMinPriceInput('');
    setMaxPriceInput('');
    setSearchParams({});
  };

  return (
    <div className="container" style={{ paddingTop: '2rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.85rem', fontWeight: 800 }}>Product Catalog</h1>
          <p style={{ margin: '0.25rem 0 0', color: 'var(--text-muted)' }}>
            {productsData.totalElements} {productsData.totalElements === 1 ? 'product' : 'products'} found
            {category ? ` in "${category}"` : ''}
            {q ? ` matching "${q}"` : ''}
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
          <label htmlFor="sort-select" className="form-label" style={{ margin: 0 }}>Sort by</label>
          <select
            id="sort-select"
            className="form-select"
            style={{ width: 'auto', minWidth: 185 }}
            value={sort}
            onChange={(e) => updateFilter({ sort: e.target.value })}
          >
            <option value="newest">Newest Arrivals</option>
            <option value="featured">Featured First</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="name_asc">Name: A to Z</option>
          </select>
        </div>
      </div>

      <div className="category-strip" style={{ marginBottom: '1.5rem' }}>
        <button
          type="button"
          className={`category-chip ${category === '' ? 'active' : ''}`}
          onClick={() => updateFilter({ category: '' })}
        >
          All Categories
        </button>
        {categories.map((c) => (
          <button
            key={c.id}
            type="button"
            className={`category-chip ${category === c.slug ? 'active' : ''}`}
            onClick={() => updateFilter({ category: c.slug })}
          >
            <span>{c.name}</span>
            <span style={{ opacity: 0.75, fontSize: '0.78rem' }}>({c.productCount})</span>
          </button>
        ))}
      </div>

      <div className="shop-layout">
        <aside className="card filter-sidebar">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <strong style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <Filter size={16} /> Filters
            </strong>
            <button type="button" onClick={clearAllFilters} className="btn btn-ghost btn-sm">
              <RotateCcw size={13} /> Reset
            </button>
          </div>

          <form onSubmit={applySearchAndPrice} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Keyword</label>
              <div style={{ position: 'relative' }}>
                <Search size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  type="text"
                  className="form-input"
                  style={{ paddingLeft: '2rem' }}
                  placeholder="Name, brand, SKU..."
                  value={keywordInput}
                  onChange={(e) => setKeywordInput(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Price Range (₹)</label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  className="form-input"
                  placeholder="Min"
                  value={minPriceInput}
                  onChange={(e) => setMinPriceInput(e.target.value)}
                />
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  className="form-input"
                  placeholder="Max"
                  value={maxPriceInput}
                  onChange={(e) => setMaxPriceInput(e.target.value)}
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary btn-sm">
              Apply Filters
            </button>
          </form>

          <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: 0 }} />

          <label style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', cursor: 'pointer', fontSize: '0.9rem' }}>
            <input
              type="checkbox"
              checked={inStock}
              onChange={(e) => updateFilter({ inStock: e.target.checked })}
            />
            <span>In stock only</span>
          </label>

          <label style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', cursor: 'pointer', fontSize: '0.9rem' }}>
            <input
              type="checkbox"
              checked={featured}
              onChange={(e) => updateFilter({ featured: e.target.checked })}
            />
            <span>Featured items only</span>
          </label>
        </aside>

        <div>
          {loading ? (
            <div className="card" style={{ padding: '3.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              Searching catalog...
            </div>
          ) : productsData.content.length === 0 ? (
            <div className="card" style={{ padding: '3.5rem', textAlign: 'center' }}>
              <h3 style={{ marginBottom: '0.5rem' }}>No matching products</h3>
              <p style={{ color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
                Try clearing some filters or adjusting your search query.
              </p>
              <button type="button" onClick={clearAllFilters} className="btn btn-primary">
                Clear All Filters
              </button>
            </div>
          ) : (
            <>
              <div className="product-grid">
                {productsData.content.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {productsData.totalPages > 1 && (
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.75rem', marginTop: '2rem' }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={page <= 0}
                    onClick={() => updateFilter({ page: page - 1 }, false)}
                  >
                    <ChevronLeft size={16} /> Previous
                  </button>
                  <span style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                    Page {page + 1} of {productsData.totalPages}
                  </span>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={page + 1 >= productsData.totalPages}
                    onClick={() => updateFilter({ page: page + 1 }, false)}
                  >
                    Next <ChevronRight size={16} />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
