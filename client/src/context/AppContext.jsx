import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api.js';

const AppContext = createContext(null);
const AREA_KEY = 'souqna_area';
const AREA_CHOSEN_KEY = 'souqna_area_chosen';
const AUTH_KEY = 'souqna_token';
const USER_KEY = 'souqna_user';
const CART_KEY = 'souqna_cart';
const ORDERS_KEY = 'souqna_orders';

function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function AppProvider({ children }) {
  const [areas, setAreas] = useState([]);
  const [areasLoading, setAreasLoading] = useState(true);
  const [selectedArea, setSelectedArea] = useState(() => {
    try { return JSON.parse(localStorage.getItem(AREA_KEY)); } catch { return null; }
  });
  const [areaChosen, setAreaChosen] = useState(() => {
    try {
      if (localStorage.getItem(AREA_CHOSEN_KEY) === '1') return true;
      // Backward compat: a previously saved area means the user already chose.
      const savedArea = localStorage.getItem(AREA_KEY);
      return !!savedArea;
    } catch {
      return false;
    }
  });
  const [areaPickerOpen, setAreaPickerOpen] = useState(false);
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem(USER_KEY)); } catch { return null; }
  });
  const [cart, setCart] = useState(() => loadJSON(CART_KEY, []));
  const [orders, setOrders] = useState(() => loadJSON(ORDERS_KEY, []));
  const [toast, setToast] = useState(null);

  useEffect(() => {
    let mounted = true;
    api.get('/api/areas')
      .then((res) => {
        if (!mounted) return;
        setAreas(res.data || []);
      })
      .catch(() => {
        if (!mounted) return;
        setAreas([]);
      })
      .finally(() => mounted && setAreasLoading(false));
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    if (selectedArea) {
      localStorage.setItem(AREA_KEY, JSON.stringify(selectedArea));
    } else {
      localStorage.removeItem(AREA_KEY);
    }
  }, [selectedArea]);

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
  }, [orders]);

  // Open delivery modal once on first visit only (no saved area choice).
  useEffect(() => {
    if (!areaChosen) {
      setAreaPickerOpen(true);
    }
  }, [areaChosen]);

  const showToast = (message, type = 'info') => {
    setToast({ message, type, id: Date.now() });
    window.clearTimeout(showToast._t);
    showToast._t = window.setTimeout(() => setToast(null), 3200);
  };

  const markAreaChosen = () => {
    setAreaChosen(true);
    try { localStorage.setItem(AREA_CHOSEN_KEY, '1'); } catch {
      // ignore storage errors
    }
  };

  const chooseArea = (area) => {
    setSelectedArea(area);
    markAreaChosen();
  };

  const openAreaPicker = () => setAreaPickerOpen(true);
  const closeAreaPicker = () => {
    // Mark as chosen so the first-visit prompt does not re-open on every reload.
    markAreaChosen();
    setAreaPickerOpen(false);
  };

  const login = ({ token, user: u }) => {
    localStorage.setItem(AUTH_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(u));
    setUser(u);
  };

  const logout = () => {
    localStorage.removeItem(AUTH_KEY);
    localStorage.removeItem(USER_KEY);
    setUser(null);
  };

  // Cart helpers (Phase 2). Cart is grouped by shop at render time.
  const addToCart = (product, shop) => {
    if (!product || !shop) return;
    setCart((prev) => {
      const idx = prev.findIndex((it) => it.productId === product.id && it.shopId === shop.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
        return next;
      }
      return [...prev, {
        productId: product.id,
        shopId: shop.id,
        shopName: shop.name,
        shopLogo: shop.logo_url || shop.cover_url || '',
        deliveryFee: Number(shop.effective_delivery_fee ?? shop.delivery_fee ?? 0),
        name: product.name,
        price: Number(product.is_offer && product.offer_price ? product.offer_price : product.price),
        image: product.image_url || product.image_thumb_url || '',
        quantity: 1,
      }];
    });
  };

  const updateCartQty = (productId, shopId, delta) => {
    setCart((prev) => prev.map((it) => {
      if (it.productId !== productId || it.shopId !== shopId) return it;
      return { ...it, quantity: Math.max(1, it.quantity + delta) };
    }));
  };

  const removeFromCart = (productId, shopId) => {
    setCart((prev) => prev.filter((it) => !(it.productId === productId && it.shopId === shopId)));
  };

  const clearShopCart = (shopId) => {
    setCart((prev) => prev.filter((it) => it.shopId !== shopId));
  };

  const cartCount = cart.reduce((sum, it) => sum + it.quantity, 0);

  const placeOrder = (order) => {
    const newOrder = {
      id: `SQ-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`,
      createdAt: new Date().toISOString(),
      status: 'new', // new | preparing | delivered | cancelled
      ...order,
    };
    setOrders((prev) => [newOrder, ...prev]);
    return newOrder;
  };

  const updateOrderStatus = (orderId, status) => {
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status, updatedAt: new Date().toISOString() } : o)));
  };

  const value = useMemo(() => ({
    areas,
    areasLoading,
    selectedArea,
    setSelectedArea: chooseArea,
    areaChosen,
    areaPickerOpen,
    openAreaPicker,
    closeAreaPicker,
    user,
    login,
    logout,
    cart,
    cartCount,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearShopCart,
    orders,
    placeOrder,
    updateOrderStatus,
    toast,
    showToast,
    clearToast: () => setToast(null),
  }), [areas, areasLoading, selectedArea, areaChosen, areaPickerOpen, user, cart, cartCount, orders, toast]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
