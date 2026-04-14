import { useEffect, useMemo, useState, useCallback } from 'react'

const PLACEHOLDER_PRODUCTS = [
  {
    id: '1',
    name: 'Nike Dunk Low Retro "Panda"',
    price: 145,
    size: 'US 10',
    image: 'https://images.unsplash.com/photo-1600269452121-4f2416e55c28?w=600&h=600&fit=crop&q=80',
    tag: 'Popular',
  },
  {
    id: '2',
    name: 'Jordan 4 Retro "Military Black"',
    price: 215,
    size: 'US 9.5',
    image: 'https://images.unsplash.com/photo-1597045566677-8cf032ed6634?w=600&h=600&fit=crop&q=80',
    tag: null,
  },
  {
    id: '3',
    name: 'New Balance 550 White Green',
    price: 132,
    size: 'US 11',
    image: 'https://images.unsplash.com/photo-1539185441755-769473a23570?w=600&h=600&fit=crop&q=80',
    tag: 'New',
  },
  {
    id: '4',
    name: 'Yeezy Slide "Onyx"',
    price: 88,
    size: 'US 10',
    image: 'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=600&h=600&fit=crop&q=80',
    tag: null,
  },
  {
    id: '5',
    name: 'Nike Air Force 1 Low Triple White',
    price: 110,
    size: 'US 12',
    image: 'https://images.unsplash.com/photo-1584735175315-9d5df23860e6?w=600&h=600&fit=crop&q=80',
    tag: null,
  },
  {
    id: '6',
    name: 'Adidas Samba OG "Cloud White"',
    price: 118,
    size: 'US 9',
    image: 'https://images.unsplash.com/photo-1608231387042-66d1773070a5?w=600&h=600&fit=crop&q=80',
    tag: 'Hot',
  },
]

function getTrackingLink(carrier, tracking) {
  if (!tracking) return ''
  switch ((carrier || '').toLowerCase()) {
    case 'ups':
      return `https://www.ups.com/track?tracknum=${encodeURIComponent(tracking)}`
    case 'fedex':
      return `https://www.fedex.com/fedextrack/?trknbr=${encodeURIComponent(tracking)}`
    case 'usps':
      return `https://tools.usps.com/go/TrackConfirmAction?tLabels=${encodeURIComponent(tracking)}`
    default:
      return ''
  }
}

export default function App() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [cart, setCart] = useState([])
  const [cartOpen, setCartOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [view, setView] = useState('shop') // shop | orders | admin
  const [orders, setOrders] = useState([])
  const [toast, setToast] = useState('')
  const [adminForm, setAdminForm] = useState({ orderId: '', tracking: '', carrier: '' })
  const [adminMsg, setAdminMsg] = useState('')

  // Load products
  useEffect(() => {
    async function load() {
      try {
        const res = await fetch('/.netlify/functions/products')
        if (res.ok) {
          const data = await res.json()
          if (data.length > 0) {
            setProducts(data)
          } else {
            setProducts(PLACEHOLDER_PRODUCTS)
          }
        } else {
          setProducts(PLACEHOLDER_PRODUCTS)
        }
      } catch {
        setProducts(PLACEHOLDER_PRODUCTS)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  // Load orders when switching to orders view
  useEffect(() => {
    if (view !== 'orders') return
    async function loadOrders() {
      try {
        const res = await fetch('/.netlify/functions/orders')
        if (res.ok) {
          setOrders(await res.json())
        }
      } catch {
        // orders will remain empty
      }
    }
    loadOrders()
  }, [view])

  const showToast = useCallback((msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 2200)
  }, [])

  // Cart operations
  const addToCart = useCallback((product) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.id === product.id)
      if (existing) {
        return prev.map((i) =>
          i.id === product.id ? { ...i, qty: i.qty + 1 } : i
        )
      }
      return [...prev, { ...product, qty: 1 }]
    })
    showToast(`Added to cart`)
  }, [showToast])

  const updateQty = useCallback((id, delta) => {
    setCart((prev) => {
      const updated = prev.map((i) =>
        i.id === id ? { ...i, qty: Math.max(0, i.qty + delta) } : i
      )
      return updated.filter((i) => i.qty > 0)
    })
  }, [])

  const cartTotal = useMemo(
    () => cart.reduce((sum, i) => sum + i.price * i.qty, 0),
    [cart]
  )
  const cartCount = useMemo(
    () => cart.reduce((sum, i) => sum + i.qty, 0),
    [cart]
  )

  // Checkout
  const handleCheckout = useCallback(async () => {
    if (cart.length === 0) return
    try {
      const res = await fetch('/.netlify/functions/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: cart }),
      })
      if (res.ok) {
        setCart([])
        setCartOpen(false)
        showToast('Order placed successfully')
      }
    } catch {
      showToast('Order failed — try again')
    }
  }, [cart, showToast])

  // Admin update tracking
  const handleAdminUpdate = useCallback(async () => {
    if (!adminForm.orderId) return
    setAdminMsg('')
    try {
      const res = await fetch('/.netlify/functions/orders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: adminForm.orderId,
          tracking: adminForm.tracking,
          carrier: adminForm.carrier,
        }),
      })
      if (res.ok) {
        setAdminMsg('Tracking updated')
        setAdminForm({ orderId: '', tracking: '', carrier: '' })
      } else {
        setAdminMsg('Update failed')
      }
    } catch {
      setAdminMsg('Update failed')
    }
  }, [adminForm])

  const filtered = useMemo(() => {
    if (!search) return products
    const q = search.toLowerCase()
    return products.filter((p) => p.name?.toLowerCase().includes(q))
  }, [products, search])

  return (
    <>
      {/* Header */}
      <header className="site-header">
        <div className="header-inner">
          <a href="/" className="logo">
            wiggen<span>.supply</span>
          </a>
          <div className="header-actions">
            <button
              className={`nav-link ${view === 'shop' ? 'active' : ''}`}
              onClick={() => setView('shop')}
            >
              Shop
            </button>
            <button
              className={`nav-link ${view === 'orders' ? 'active' : ''}`}
              onClick={() => setView('orders')}
            >
              Orders
            </button>
            <button
              className={`nav-link ${view === 'admin' ? 'active' : ''}`}
              onClick={() => setView('admin')}
            >
              Admin
            </button>
            <button className="cart-btn" onClick={() => setCartOpen(true)}>
              Cart
              {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
            </button>
          </div>
        </div>
      </header>

      <main className="site-wrapper">
        {/* Shop View */}
        {view === 'shop' && (
          <>
            <div className="search-bar">
              <input
                className="search-input"
                placeholder="Search products..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <p className="section-label">
              {search ? `Results for "${search}"` : 'All Products'}
            </p>

            {loading ? (
              <div className="skeleton-grid">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div key={n} className="skeleton-card">
                    <div className="skeleton-img" />
                    <div className="skeleton-body">
                      <div className="skeleton-line" />
                      <div className="skeleton-line" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">
                  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <circle cx="11" cy="11" r="8" />
                    <path d="M21 21l-4.35-4.35" />
                  </svg>
                </div>
                <p className="empty-state-text">No products match your search</p>
              </div>
            ) : (
              <div className="product-grid">
                {filtered.map((p) => (
                  <div key={p.id} className="product-card">
                    <div className="product-image-wrap">
                      <img src={p.image} alt={p.name} loading="lazy" />
                      {p.tag && <span className="product-tag">{p.tag}</span>}
                    </div>
                    <div className="product-info">
                      <div className="product-name">{p.name}</div>
                      <div className="product-meta">
                        <span className="product-price">${p.price}</span>
                        {p.size && <span className="product-size">{p.size}</span>}
                      </div>
                      <button
                        className="add-btn"
                        onClick={() => addToCart(p)}
                      >
                        Add to Cart
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* Orders View */}
        {view === 'orders' && (
          <div className="orders-section" style={{ marginTop: 32 }}>
            <p className="section-label">Your Orders</p>
            {orders.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">
                  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <rect x="2" y="7" width="20" height="14" rx="2" />
                    <path d="M16 7V5a4 4 0 0 0-8 0v2" />
                  </svg>
                </div>
                <p className="empty-state-text">No orders yet</p>
              </div>
            ) : (
              <div className="orders-grid">
                {orders.map((o) => (
                  <div key={o.id} className="order-card">
                    <div>
                      <div className="order-id">#{o.id.slice(0, 8)}</div>
                      <div className="order-items-summary">
                        {o.items?.map((i) => i.name).join(', ')}
                      </div>
                    </div>
                    <span className={`order-status ${o.status}`}>{o.status}</span>
                    <span className="order-total">${o.total?.toFixed(2)}</span>
                    {o.tracking_number && (
                      <a
                        href={getTrackingLink(o.carrier, o.tracking_number)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="track-link"
                      >
                        Track ({o.carrier})
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Admin View */}
        {view === 'admin' && (
          <div className="admin-section" style={{ marginTop: 32 }}>
            <h2 className="admin-title">Shipping Admin</h2>
            <div className="admin-form">
              <input
                className="admin-input"
                placeholder="Order ID"
                value={adminForm.orderId}
                onChange={(e) =>
                  setAdminForm({ ...adminForm, orderId: e.target.value })
                }
              />
              <input
                className="admin-input"
                placeholder="Tracking number"
                value={adminForm.tracking}
                onChange={(e) =>
                  setAdminForm({ ...adminForm, tracking: e.target.value })
                }
              />
              <input
                className="admin-input"
                placeholder="Carrier (ups, fedex, usps)"
                value={adminForm.carrier}
                onChange={(e) =>
                  setAdminForm({ ...adminForm, carrier: e.target.value })
                }
              />
              <button className="admin-submit" onClick={handleAdminUpdate}>
                Update Tracking
              </button>
              {adminMsg && <p className="admin-msg">{adminMsg}</p>}
            </div>
          </div>
        )}
      </main>

      {/* Cart Overlay + Drawer */}
      <div
        className={`cart-overlay ${cartOpen ? 'open' : ''}`}
        onClick={() => setCartOpen(false)}
      />
      <div className={`cart-drawer ${cartOpen ? 'open' : ''}`}>
        <div className="cart-header">
          <span className="cart-title">Cart ({cartCount})</span>
          <button className="cart-close" onClick={() => setCartOpen(false)}>
            &times;
          </button>
        </div>
        <div className="cart-items">
          {cart.length === 0 ? (
            <p className="cart-empty">Your cart is empty</p>
          ) : (
            cart.map((item) => (
              <div key={item.id} className="cart-item">
                <img
                  className="cart-item-img"
                  src={item.image}
                  alt={item.name}
                />
                <div className="cart-item-details">
                  <div className="cart-item-name">{item.name}</div>
                  <div className="cart-item-price">
                    ${item.price} {item.size && `/ ${item.size}`}
                  </div>
                </div>
                <div className="cart-item-actions">
                  <button className="qty-btn" onClick={() => updateQty(item.id, -1)}>
                    &minus;
                  </button>
                  <span className="qty-count">{item.qty}</span>
                  <button className="qty-btn" onClick={() => updateQty(item.id, 1)}>
                    +
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
        {cart.length > 0 && (
          <div className="cart-footer">
            <div className="cart-total">
              <span className="cart-total-label">Total</span>
              <span className="cart-total-value">${cartTotal.toFixed(2)}</span>
            </div>
            <button className="checkout-btn" onClick={handleCheckout}>
              Place Order
            </button>
          </div>
        )}
      </div>

      {/* Toast */}
      <div className={`toast ${toast ? 'visible' : ''}`}>{toast}</div>

      {/* Footer */}
      <footer className="site-footer">
        <p className="footer-text">&copy; 2026 wiggen.supply</p>
      </footer>
    </>
  )
}
