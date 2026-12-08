import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api, { extractErrorMessage } from '../api/axiosClient';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const CartContext = createContext(null);
const GUEST_CART_KEY = 'estore_guest_cart';

function computeGuestCartSummary(guestItems) {
  const items = guestItems.map((item) => {
    const unitPrice = Number(item.unitPrice || 0);
    const lineTotal = unitPrice * item.quantity;
    return {
      ...item,
      lineTotal,
      inStock: (item.availableStock ?? 99) >= item.quantity
    };
  });
  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = Number(items.reduce((sum, i) => sum + i.lineTotal, 0).toFixed(2));
  const estimatedShipping = items.length === 0 ? 0 : (subtotal >= 2500 ? 0 : 99);
  const estimatedTax = items.length === 0 ? 0 : Number((subtotal * 0.18).toFixed(2));
  const estimatedTotal = Number((subtotal + estimatedShipping + estimatedTax).toFixed(2));

  return {
    items,
    totalItems,
    subtotal,
    estimatedShipping,
    estimatedTax,
    estimatedTotal
  };
}

export function CartProvider({ children }) {
  const { isAuthenticated, isAdmin } = useAuth();
  const { showToast } = useToast();
  const [cart, setCart] = useState({
    items: [],
    totalItems: 0,
    subtotal: 0,
    estimatedShipping: 0,
    estimatedTax: 0,
    estimatedTotal: 0
  });
  const [cartLoading, setCartLoading] = useState(false);

  const loadGuestCart = useCallback(() => {
    try {
      const raw = localStorage.getItem(GUEST_CART_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      setCart(computeGuestCartSummary(parsed));
    } catch {
      setCart(computeGuestCartSummary([]));
    }
  }, []);

  const syncAndFetchCart = useCallback(async () => {
    if (!isAuthenticated || isAdmin) {
      loadGuestCart();
      return;
    }

    setCartLoading(true);
    try {
      const rawGuest = localStorage.getItem(GUEST_CART_KEY);
      const guestItems = rawGuest ? JSON.parse(rawGuest) : [];
      if (guestItems.length > 0) {
        const mergePayload = {
          items: guestItems.map((g) => ({ productId: g.productId, quantity: g.quantity }))
        };
        const { data } = await api.post('/cart/merge', mergePayload);
        localStorage.removeItem(GUEST_CART_KEY);
        setCart(data);
      } else {
        const { data } = await api.get('/cart');
        setCart(data);
      }
    } catch (err) {
      showToast(extractErrorMessage(err, 'Could not load shopping cart'), 'error');
    } finally {
      setCartLoading(false);
    }
  }, [isAuthenticated, isAdmin, loadGuestCart, showToast]);

  useEffect(() => {
    syncAndFetchCart();
  }, [syncAndFetchCart]);

  const addToCart = async (product, quantity = 1) => {
    if (product.stockQuantity <= 0) {
      showToast('This product is out of stock', 'error');
      return;
    }

    if (!isAuthenticated) {
      const raw = localStorage.getItem(GUEST_CART_KEY);
      const guestItems = raw ? JSON.parse(raw) : [];
      const existing = guestItems.find((i) => i.productId === product.id);
      if (existing) {
        const nextQty = Math.min(existing.quantity + quantity, product.stockQuantity);
        existing.quantity = nextQty;
      } else {
        guestItems.push({
          id: product.id,
          productId: product.id,
          productName: product.name,
          productSku: product.sku,
          brand: product.brand,
          imageUrl: product.imageUrl,
          unitPrice: product.price,
          quantity: Math.min(quantity, product.stockQuantity),
          availableStock: product.stockQuantity
        });
      }
      localStorage.setItem(GUEST_CART_KEY, JSON.stringify(guestItems));
      setCart(computeGuestCartSummary(guestItems));
      showToast(`Added "${product.name}" to cart`, 'success');
      return;
    }

    if (isAdmin) {
      showToast('Switch to a customer account to place orders', 'info');
      return;
    }

    try {
      const { data } = await api.post('/cart/items', { productId: product.id, quantity });
      setCart(data);
      showToast(`Added "${product.name}" to cart`, 'success');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to add item to cart'), 'error');
    }
  };

  const updateQuantity = async (productId, quantity) => {
    if (!isAuthenticated) {
      const raw = localStorage.getItem(GUEST_CART_KEY);
      let guestItems = raw ? JSON.parse(raw) : [];
      if (quantity <= 0) {
        guestItems = guestItems.filter((i) => i.productId !== productId);
      } else {
        guestItems = guestItems.map((i) =>
          i.productId === productId
            ? { ...i, quantity: Math.min(quantity, i.availableStock ?? 99) }
            : i
        );
      }
      localStorage.setItem(GUEST_CART_KEY, JSON.stringify(guestItems));
      setCart(computeGuestCartSummary(guestItems));
      return;
    }

    try {
      const { data } = await api.put(`/cart/items/${productId}`, { quantity });
      setCart(data);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Could not update cart quantity'), 'error');
    }
  };

  const removeFromCart = async (productId) => {
    if (!isAuthenticated) {
      const raw = localStorage.getItem(GUEST_CART_KEY);
      const guestItems = (raw ? JSON.parse(raw) : []).filter((i) => i.productId !== productId);
      localStorage.setItem(GUEST_CART_KEY, JSON.stringify(guestItems));
      setCart(computeGuestCartSummary(guestItems));
      showToast('Removed item from cart', 'info');
      return;
    }

    try {
      const { data } = await api.delete(`/cart/items/${productId}`);
      setCart(data);
      showToast('Removed item from cart', 'info');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Could not remove item'), 'error');
    }
  };

  const clearCart = async () => {
    if (!isAuthenticated) {
      localStorage.removeItem(GUEST_CART_KEY);
      setCart(computeGuestCartSummary([]));
      return;
    }
    try {
      const { data } = await api.delete('/cart');
      setCart(data);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Could not clear cart'), 'error');
    }
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        cartLoading,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        refreshCart: syncAndFetchCart
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
