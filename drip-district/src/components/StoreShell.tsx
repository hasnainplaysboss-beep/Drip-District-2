
"use client";

import Link from "next/link";
import { useState, useEffect, useRef } from "react";
import {
  Search,
  UserRound,
  ShoppingBag,
  Menu,
  X,
  LogOut,
  Heart,
} from "lucide-react";
import { useCart } from "./cart/CartProvider";
import { formatGBP } from "@/lib/money";

export function Header({ isLoggedIn }: { isLoggedIn: boolean }) {
  const [open, setOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [activeMegaMenu, setActiveMegaMenu] = useState<"men" | "women" | null>(null);
  const [searchSuggestions, setSearchSuggestions] = useState<string[]>(["Search products"]);
  const [searchSuggestionIndex, setSearchSuggestionIndex] = useState(0);
  const [typedSearchSuggestion, setTypedSearchSuggestion] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [liveSearchResults, setLiveSearchResults] = useState<Array<{ id: string; title: string; slug: string; image: string | null; pricePence: number | null }>>([]);
  const [searchFocused, setSearchFocused] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);
  const { count, items, remove } = useCart();
  const cartTotal = items.reduce((total, item) => total + item.price * item.quantity, 0);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/search-suggestions")
      .then((response) => response.ok ? response.json() : [])
      .then((names: unknown) => {
        if (!cancelled && Array.isArray(names)) {
          const validNames = names.filter((name): name is string => typeof name === "string" && name.trim().length > 0);
          if (validNames.length) setSearchSuggestions(validNames);
        }
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    const phrase = searchSuggestions[searchSuggestionIndex] ?? "products";
    const typingDuration = 2600;
    const characterDelay = Math.max(25, typingDuration / Math.max(phrase.length, 1));
    let character = 0;
    let timeout: number;

    setTypedSearchSuggestion("");

    function typeNextCharacter() {
      character += 1;
      setTypedSearchSuggestion(phrase.slice(0, character));

      if (character < phrase.length) {
        timeout = window.setTimeout(typeNextCharacter, characterDelay);
      } else {
        timeout = window.setTimeout(() => {
          setSearchSuggestionIndex((current) => (current + 1) % searchSuggestions.length);
        }, 650);
      }
    }

    timeout = window.setTimeout(typeNextCharacter, characterDelay);
    return () => window.clearTimeout(timeout);
  }, [searchSuggestions, searchSuggestionIndex]);

  useEffect(() => {
    const query = searchQuery.trim();
    if (!query) {
      setLiveSearchResults([]);
      return;
    }
    const controller = new AbortController();
    const timeout = window.setTimeout(() => {
      fetch(`/api/search-suggestions?q=${encodeURIComponent(query)}`, { signal: controller.signal })
        .then((response) => response.ok ? response.json() : [])
        .then((results: unknown) => {
          if (Array.isArray(results)) setLiveSearchResults(results);
        })
        .catch((error: unknown) => {
          if (error instanceof Error && error.name !== "AbortError") setLiveSearchResults([]);
        });
    }, 120);
    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [searchQuery]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        accountRef.current &&
        !accountRef.current.contains(event.target as Node)
      ) {
        setAccountOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setAccountOpen(false);
        setCartOpen(false);
        setActiveMegaMenu(null);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  async function signOut() {
    try {
      await fetch("/api/account/logout", {
        method: "POST",
      });

      window.location.href = "/login";
    } catch {
      window.location.href = "/login";
    }
  }

  return (
    <>
      <div className="announcement">
        FREE UK DELIVERY ON ORDERS OVER £75 <span> | </span>
        <Link href="/shop">SHOP NOW ↗</Link>
      </div>

      <header className="site-header" onMouseLeave={() => setActiveMegaMenu(null)}>
        <div className="header-top-row">
          <Link
            className="brand-logo"
            href="/"
            aria-label="Drip Plugz home"
          >
            <span className="crown">♛</span>
            <span>
              DRIP
              <br />
              PLUGZ
            </span>
          </Link>

          <nav className="desktop-nav" aria-label="Main navigation">
          <button type="button" className={activeMegaMenu === "men" ? "mega-trigger active" : "mega-trigger"} aria-expanded={activeMegaMenu === "men"} aria-controls="gender-mega-menu" onMouseEnter={() => setActiveMegaMenu("men")} onFocus={() => setActiveMegaMenu("men")} onClick={() => setActiveMegaMenu(activeMegaMenu === "men" ? null : "men")}>MEN <span>⌄</span></button>
          <button type="button" className={activeMegaMenu === "women" ? "mega-trigger active" : "mega-trigger"} aria-expanded={activeMegaMenu === "women"} aria-controls="gender-mega-menu" onMouseEnter={() => setActiveMegaMenu("women")} onFocus={() => setActiveMegaMenu("women")} onClick={() => setActiveMegaMenu(activeMegaMenu === "women" ? null : "women")}>WOMEN <span>⌄</span></button>
          <Link href="/electronics" onMouseEnter={() => setActiveMegaMenu(null)}>ELECTRONICS</Link>
          <Link href="/uk" onMouseEnter={() => setActiveMegaMenu(null)}>UK</Link>
          </nav>

          <form className="header-search" action="/shop" method="get" role="search" autoComplete="off">
            <Search aria-hidden="true" />
            <input
              type="search"
              name="q"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => window.setTimeout(() => setSearchFocused(false), 140)}
              placeholder={`Search ${typedSearchSuggestion}`}
              aria-label="Search products"
              aria-expanded={searchFocused && searchQuery.trim().length > 0}
              aria-controls="live-search-results"
            />
            <button type="submit">SEARCH</button>
            {searchFocused && searchQuery.trim() && (
              <div className="live-search-results" id="live-search-results">
                {liveSearchResults.length ? liveSearchResults.map((product) => (
                  <Link className="live-search-result" href={`/product/${product.slug}`} key={product.id} onClick={() => { setSearchFocused(false); setSearchQuery(""); }}>
                    {product.image ? <img src={product.image} alt="" /> : <span className="live-search-result-image" />}
                    <span className="live-search-result-title">{product.title}</span>
                    {product.pricePence !== null && <strong>{formatGBP(product.pricePence)}</strong>}
                  </Link>
                )) : (
                  <div className="live-search-empty">No matching products</div>
                )}
                <button className="live-search-view-all" type="submit">VIEW ALL RESULTS</button>
              </div>
            )}
          </form>
          <div className="header-actions">
          <div
            ref={accountRef}
            style={{ position: "relative", display: "flex" }}
          >
            <button
              type="button"
              onClick={() => setAccountOpen(!accountOpen)}
              aria-label="Account menu"
              aria-expanded={accountOpen}
              style={{
                background: "none",
                border: "none",
                color: "inherit",
                padding: "4px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
              }}
            >
              <UserRound />
            </button>

            {accountOpen && (
              <div
                style={{
                  position: "absolute",
                  top: "calc(100% + 12px)",
                  right: 0,
                  width: "175px",
                  background: "#111",
                  color: "#fff",
                  border: "1px solid #444",
                  borderRadius: "5px",
                  padding: "7px 0",
                  zIndex: 1000,
                  boxShadow: "0 8px 24px rgba(0,0,0,0.3)",
                }}
              >
                {!isLoggedIn ? (
                  <>
                    <Link href="/signup" onClick={() => setAccountOpen(false)} style={dropdownLink}>Create Account</Link>
                    <Link href="/login" onClick={() => setAccountOpen(false)} style={dropdownLink}>Login</Link>
                  </>
                ) : (
                  <>
                <Link
                  href="/account#account"
                  onClick={() => setAccountOpen(false)}
                  style={dropdownLink}
                >
                  My Account
                </Link>

                <Link
                  href="/account#orders"
                  onClick={() => setAccountOpen(false)}
                  style={dropdownLink}
                >
                  My Orders
                </Link>

                <Link href="/track-order" onClick={() => setAccountOpen(false)} style={dropdownLink}>Track Order</Link>

                <button
                  type="button"
                  onClick={signOut}
                  style={{
                    ...dropdownLink,
                    width: "100%",
                    border: "none",
                    background: "none",
                    textAlign: "left",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                  }}
                >
                  <LogOut size={15} />
                  Sign Out
                </button>
                  </>
                )}
              </div>
            )}
          </div>

          <Link href="/wishlist" aria-label="Wishlist" className="header-icon-link">
            <Heart />
          </Link>
          <button type="button" aria-label="Open basket" aria-expanded={cartOpen} className="bag header-cart-button" onClick={() => setCartOpen(true)}>
            <ShoppingBag />
            <small>{count}</small>
          </button>
          </div>
          <button className="mobile-menu" onClick={() => setOpen(!open)} aria-label="Toggle menu">
            {open ? <X /> : <Menu />}
          </button>
        </div>

        <nav className="mobile-category-nav" aria-label="Shop categories">
          <Link href="/shop?gender=men">MEN</Link>
          <Link href="/shop?gender=women">WOMEN</Link>
          <Link href="/electronics">ELECTRONICS</Link>
          <Link href="/uk">UK</Link>
        </nav>

        {activeMegaMenu && (
          <div id="gender-mega-menu" className="mega-menu-panel">
            <div className="mega-menu-inner">
              <span className="mega-menu-title">{activeMegaMenu === "men" ? "MEN" : "WOMEN"}</span>
              <Link className="mega-menu-shop-all" href={activeMegaMenu === "men" ? "/shop?gender=men" : "/shop?gender=women"} onClick={() => setActiveMegaMenu(null)}>SHOP ALL <span>↗</span></Link>
              <Link href={activeMegaMenu === "men" ? "/clothing/mens" : "/clothing/womens"} onClick={() => setActiveMegaMenu(null)}>CLOTHING <span>↗</span></Link>
              <Link href={activeMegaMenu === "men" ? "/footwear/mens" : "/footwear/womens"} onClick={() => setActiveMegaMenu(null)}>FOOTWEAR <span>↗</span></Link>
              <Link href={activeMegaMenu === "men" ? "/accessories/mens" : "/accessories/womens"} onClick={() => setActiveMegaMenu(null)}>ACCESSORIES <span>↗</span></Link>
            </div>
          </div>
        )}

      </header>

      {cartOpen && (
        <div className="cart-drawer-backdrop" role="presentation" onClick={() => setCartOpen(false)}>
          <aside className="cart-drawer" role="dialog" aria-modal="true" aria-label="Your shopping bag" onClick={(event) => event.stopPropagation()}>
            <div className="cart-drawer-header">
              <div><span className="cart-drawer-eyebrow">DRIP PLUGZ</span><h2>Your bag ({count})</h2></div>
              <button type="button" className="cart-drawer-close" aria-label="Close basket" onClick={() => setCartOpen(false)}><X /></button>
            </div>
            <div className="cart-drawer-content">
              {items.length === 0 ? (
                <div className="cart-drawer-empty">
                  <ShoppingBag size={34} />
                  <h3>Your bag is empty</h3>
                  <p>Find something you like and add it to your bag.</p>
                  <Link href="/shop" className="cart-drawer-primary" onClick={() => setCartOpen(false)}>SHOP NOW</Link>
                </div>
              ) : (
                <>
                  <div className="cart-drawer-items">
                    {items.map((item) => (
                      <div className="cart-drawer-item" key={item.id}>
                        {item.image ? <img src={item.image} alt={item.title} /> : <div className="cart-drawer-item-placeholder"><ShoppingBag /></div>}
                        <div className="cart-drawer-item-info">
                          <strong>{item.title}</strong>
                          {item.colour && <span>Colour: {item.colour}</span>}
                          {item.size && <span>Size: {item.size}</span>}
                          <span>Qty: {item.quantity} · {item.delivery} delivery</span>
                          <button type="button" onClick={() => remove(item.id)}>Remove</button>
                        </div>
                        <strong className="cart-drawer-item-price">{formatGBP(item.price * item.quantity)}</strong>
                      </div>
                    ))}
                  </div>
                  <div className="cart-drawer-summary">
                    <div><span>Subtotal</span><strong>{formatGBP(cartTotal)}</strong></div>
                    <p>Delivery and discounts are calculated at checkout.</p>
                    <Link href="/checkout" className="cart-drawer-primary" onClick={() => setCartOpen(false)}>CHECKOUT</Link>
                    <Link href="/cart" className="cart-drawer-secondary" onClick={() => setCartOpen(false)}>VIEW BAG</Link>
                  </div>
                </>
              )}
            </div>
          </aside>
        </div>
      )}

      {open && (
        <nav className="mobile-nav">
          {[
            "/",
            "/shop",
            "/clothing",
            "/clothing/mens",
            "/clothing/womens",
            "/electronics",
            "/uk",
            "/accessories",
            "/accessories/mens",
            "/accessories/womens",
            "/footwear",
            "/footwear/mens",
            "/footwear/womens",
            "/about",
            "/contact",
            "/account",
          ].map((href) => (
            <Link
              onClick={() => setOpen(false)}
              key={href}
              href={href}
            >
              {href === "/"
                ? "HOME"
                : href.slice(1).replaceAll("/", " ").toUpperCase()}
            </Link>
          ))}
        </nav>
      )}
    </>
  );
}

const dropdownLink: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  padding: "11px 14px",
  color: "#fff",
  textDecoration: "none",
  fontSize: "13px",
};

export function Footer() {
  const [a, setA] = useState(false);
  const [b, setB] = useState(false);

  return (
    <footer className="footer">
      <div className="footer-brand">
        DRIP PLUGZ
        <p>THE PLUGZ OF WHAT&apos;S NEXT.</p>
      </div>

      <div className="footer-accordions">
        <section>
          <button onClick={() => setA(!a)}>
            CUSTOMER SERVICE <b>{a ? "−" : "+"}</b>
          </button>

          {a && (
            <div className="footer-links">
              <Link href="/contact">Contact us</Link>
              <Link href="/faq">FAQs</Link>
              <Link href="/delivery">Delivery</Link>
              <Link href="/track-order">Track an order</Link>
              <Link href="/returns">Returns</Link>
            </div>
          )}
        </section>

        <section>
          <button onClick={() => setB(!b)}>
            EXPLORE DRIP PLUGZ <b>{b ? "−" : "+"}</b>
          </button>

          {b && (
            <div className="footer-links">
              <Link href="/shop">Shop all</Link>
              <Link href="/clothing">Clothing</Link>
              <Link href="/electronics">Electronics</Link>
              <Link href="/uk">UK</Link>
              <Link href="/accessories">Accessories</Link>
              <Link href="/footwear">Footwear</Link>
              <Link href="/account">My account</Link>
              <Link href="/wishlist">Wishlist</Link>
            </div>
          )}
        </section>
      </div>

      <div className="payment-badges">
        <span>VISA</span>
        <span>mastercard</span>
        <span>AMEX</span>
        <span>PayPal</span>
        <span>Apple Pay</span>
        <span>Klarna*</span>
      </div>

      <div className="country">
        <label htmlFor="country">COUNTRY / REGION</label>
        <select id="country" defaultValue="uk">
          <option value="uk">United Kingdom (GBP £)</option>
        </select>
      </div>

      <div className="legal">
        <Link href="/privacy">Privacy</Link>
        <Link href="/terms">Terms</Link>
        <Link href="/cookies">Cookie Policy</Link>
        <Link href="/faq">FAQs</Link>
        <button type="button" onClick={() => window.dispatchEvent(new Event("dd-open-cookie-settings"))} style={{ background: "none", border: 0, padding: 0, color: "inherit", cursor: "pointer", font: "inherit" }}>Cookie settings</button>
        <span>© {new Date().getFullYear()} DRIP PLUGZ</span>
      </div>
    </footer>
  );
}
