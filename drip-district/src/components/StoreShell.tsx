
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

export function Header() {
  const [open, setOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);
  const { count } = useCart();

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

      <header className="site-header">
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

        <nav className="desktop-nav">
          <Link href="/">HOME</Link>
          <Link href="/shop">SHOP</Link>
          <Link href="/clothing">CLOTHING⌄</Link>
          <Link href="/electronics">TECH⌄</Link>
          <Link href="/accessories">ACCESSORIES⌄</Link>
          <Link href="/about">ABOUT</Link>
          <Link href="/contact">CONTACT</Link>
        </nav>

        <div className="header-actions">
          <Link href="/shop" aria-label="Search">
            <Search />
          </Link>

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

                <Link
                  href="/wishlist"
                  onClick={() => setAccountOpen(false)}
                  style={{ ...dropdownLink, gap: "8px" }}
                >
                  <Heart size={15} />
                  My Wishlists
                </Link>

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
              </div>
            )}
          </div>

          <Link href="/cart" aria-label="Basket" className="bag">
            <ShoppingBag />
            <small>{count}</small>
          </Link>

          <button
            className="mobile-menu"
            onClick={() => setOpen(!open)}
            aria-label="Toggle menu"
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </header>

      {open && (
        <nav className="mobile-nav">
          {[
            "/",
            "/shop",
            "/clothing",
            "/clothing/mens",
            "/clothing/womens",
            "/electronics",
            "/accessories",
            "/accessories/mens",
            "/accessories/womens",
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
              <Link href="/accessories">Accessories</Link>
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
