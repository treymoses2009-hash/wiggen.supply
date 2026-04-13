import { useEffect, useMemo, useState } from "react";
import { loadStripe } from "@stripe/stripe-js";
import { createClient } from "@supabase/supabase-js";

const stripePromise = loadStripe("YOUR_STRIPE_PUBLISHABLE_KEY");

const supabase = createClient(
  "YOUR_SUPABASE_URL",
  "YOUR_SUPABASE_ANON_KEY"
);

export default function ResellSite() {
  const [user, setUser] = useState(null);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [cart, setCart] = useState([]);

  const [search, setSearch] = useState("");
  const [viewOrders, setViewOrders] = useState(false);

  const [adminTracking, setAdminTracking] = useState({ orderId: "", tracking: "", carrier: "" });

  // AUTH
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data?.user || null));
  }, []);

  // LOAD PRODUCTS
  useEffect(() => {
    supabase.from("products").select("*").then(({ data }) => setProducts(data || []));
  }, []);

  // LOAD ORDERS
  useEffect(() => {
    if (!user) return;
    supabase.from("orders").select("*").eq("user_id", user.id)
      .then(({ data }) => setOrders(data || []));
  }, [user]);

  // CART
  const addToCart = (p) => {
    setCart((prev) => {
      const exists = prev.find((i) => i.id === p.id);
      if (exists) {
        return prev.map((i) => i.id === p.id ? { ...i, qty: i.qty + 1 } : i);
      }
      return [...prev, { ...p, qty: 1 }];
    });
  };

  const cartTotal = cart.reduce((a, b) => a + b.price * b.qty, 0);
  const cartCount = cart.reduce((a, b) => a + b.qty, 0);

  // CHECKOUT
  const handleCheckout = async () => {
    const stripe = await stripePromise;

    const res = await fetch("/api/create-checkout-session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cart, userId: user?.id })
    });

    const session = await res.json();
    await stripe.redirectToCheckout({ sessionId: session.id });
  };

  // UPDATE TRACKING
  const updateTracking = async () => {
    if (!adminTracking.orderId) return;

    await supabase.from("orders")
      .update({
        tracking_number: adminTracking.tracking,
        carrier: adminTracking.carrier,
        status: "shipped"
      })
      .eq("id", adminTracking.orderId);

    alert("Tracking updated");
  };

  // TRACKING LINKS
  const getTrackingLink = (carrier, tracking) => {
    if (!tracking) return "";

    switch ((carrier || "").toLowerCase()) {
      case "ups":
        return `https://www.ups.com/track?tracknum=${tracking}`;
      case "fedex":
        return `https://www.fedex.com/fedextrack/?trknbr=${tracking}`;
      case "usps":
        return `https://tools.usps.com/go/TrackConfirmAction?tLabels=${tracking}`;
      default:
        return "";
    }
  };

  const filtered = useMemo(() => {
    return products.filter((p) =>
      p.name?.toLowerCase().includes(search.toLowerCase())
    );
  }, [products, search]);

  return (
    <div className="min-h-screen bg-black text-white p-6">
      <h1 className="text-3xl font-bold">wiggen.resells</h1>

      <input
        className="w-full p-2 text-black mt-4"
        placeholder="Search products"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {/* PRODUCTS */}
      <div className="grid md:grid-cols-3 gap-4 mt-6">
        {filtered.map((p) => (
          <div key={p.id} className="bg-zinc-900 p-4 rounded">
            <img src={p.image} className="h-40 w-full object-cover" />
            <p className="font-bold">{p.name}</p>
            <p>${p.price}</p>

            <button
              onClick={() => addToCart(p)}
              className="bg-white text-black w-full mt-2"
            >
              Add to Cart
            </button>
          </div>
        ))}
      </div>

      {/* CHECKOUT */}
      <button
        onClick={handleCheckout}
        className="fixed bottom-4 right-4 bg-green-500 text-black p-4 rounded"
      >
        Checkout ({cartCount})
      </button>

      {/* ORDERS */}
      {viewOrders && (
        <div className="bg-zinc-900 p-4 mt-6">
          <h2 className="text-xl font-bold">Order Tracking</h2>

          {orders.map((o) => (
            <div key={o.id} className="border-b border-zinc-700 py-3">
              <p>Order #{o.id}</p>
              <p>Status: {o.status}</p>

              {o.tracking_number && (
                <a
                  href={getTrackingLink(o.carrier, o.tracking_number)}
                  target="_blank"
                  className="text-blue-400"
                >
                  Track Package ({o.carrier})
                </a>
              )}
            </div>
          ))}
        </div>
      )}

      {/* ADMIN SHIPPING PANEL */}
      <div className="bg-zinc-900 p-4 mt-6">
        <h2 className="font-bold">Shipping Admin Panel</h2>

        <input
          className="text-black p-1 m-1"
          placeholder="Order ID"
          onChange={(e) => setAdminTracking({ ...adminTracking, orderId: e.target.value })}
        />

        <input
          className="text-black p-1 m-1"
          placeholder="Tracking Number"
          onChange={(e) => setAdminTracking({ ...adminTracking, tracking: e.target.value })}
        />

        <input
          className="text-black p-1 m-1"
          placeholder="Carrier"
          onChange={(e) => setAdminTracking({ ...adminTracking, carrier: e.target.value })}
        />

        <button
          onClick={updateTracking}
          className="bg-blue-500 text-white px-3 py-1"
        >
          Update Tracking
        </button>
      </div>

      <footer className="text-center text-gray-500 mt-10">
        © 2026 wiggen.resells
      </footer>
    </div>
  );
}
