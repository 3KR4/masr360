"use client";
import Image from "@/components/ui/AppImage";
import Link from "next/link";
import React, { useContext } from "react";
import useCart from "@/hooks/client/useCart";
import { FaMinus, FaPlus, FaRegTrashCan, FaBagShopping } from "react-icons/fa6";
import useTranslate from "@/Contexts/useTranslation";
import { mainContext } from "@/Contexts/mainContext";

const fmt = (n) =>
  Number(n || 0).toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });

function MiniCart() {
  const { carts, getItemPrice, grandTotal, removeItem, updateQuantity } =
    useCart();
  const { locale } = useContext(mainContext);
  const t = useTranslate();
  const AR = locale === "AR";
  const currency = AR ? "ج.م" : "L.E";
  const pieces = carts.reduce((n, i) => n + (Number(i?.quantity) || 0), 0);

  return (
    <div className="cartMenu menu backdrop-blur mc">
      {carts.length === 0 ? (
        <div className="mc-empty">
          <span className="mc-empty-ico" aria-hidden="true">
            <FaBagShopping />
          </span>
          <h4>{t.cart.emptyCart}</h4>
          <p>{t.cart.emptyMessage}</p>
          <Link className="mc-btn mc-btn--main" href="/marketplace">
            {AR ? "تصفّح المتجر" : "Browse the marketplace"}
          </Link>
        </div>
      ) : (
        <>
          <div className="mc-head">
            <h4>{AR ? "سلتك" : "Your cart"}</h4>
            <span className="mc-count">
              {AR ? `${pieces} قطعة` : `${pieces} ${pieces === 1 ? "item" : "items"}`}
            </span>
          </div>

          <div className="mc-list">
            {carts.map((item) => {
              const unit = getItemPrice(item);
              const qty = Number(item?.quantity) || 1;
              const stock = Number(item?.stock);
              const atMax = Number.isFinite(stock) && stock > 0 && qty >= stock;
              return (
                <div key={item?.id} className="mc-item">
                  <Link
                    href={`/marketplace/${item?.id}`}
                    className="mc-thumb"
                    tabIndex={-1}
                    aria-hidden="true"
                  >
                    <Image
                      src={item?.images?.[0]}
                      alt=""
                      width={64}
                      height={64}
                    />
                  </Link>

                  <div className="mc-info">
                    <Link className="mc-name" href={`/marketplace/${item?.id}`}>
                      {item?.name}
                    </Link>
                    <div className="mc-row">
                      <span className="mc-price-wrap">
                        <strong className="mc-price">
                          {fmt(unit * qty)} <small>{currency}</small>
                        </strong>
                        {item?.sale > 0 && (
                          <span className="mc-off">-{item.sale}%</span>
                        )}
                      </span>
                      <div className="mc-step" role="group">
                        <button
                          type="button"
                          aria-label={AR ? "تقليل الكمية" : "Decrease quantity"}
                          disabled={qty <= 1}
                          onClick={() => updateQuantity(item.id, qty - 1)}
                        >
                          <FaMinus />
                        </button>
                        <span aria-live="polite">{qty}</span>
                        <button
                          type="button"
                          aria-label={AR ? "زيادة الكمية" : "Increase quantity"}
                          disabled={atMax}
                          onClick={() => updateQuantity(item.id, qty + 1)}
                        >
                          <FaPlus />
                        </button>
                      </div>
                    </div>
                    {qty > 1 && (
                      <span className="mc-unit">
                        {fmt(unit)} {currency} × {qty}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    className="mc-remove"
                    aria-label={AR ? "إزالة من السلة" : "Remove from cart"}
                    title={AR ? "إزالة" : "Remove"}
                    onClick={() => removeItem(item?.id)}
                  >
                    <FaRegTrashCan />
                  </button>
                </div>
              );
            })}
          </div>

          <div className="mc-foot">
            <div className="mc-total">
              <span>{AR ? "الإجمالي" : "Total"}</span>
              <strong>
                {fmt(grandTotal)} <small>{currency}</small>
              </strong>
            </div>
            <div className="mc-btns">
              <Link className="mc-btn mc-btn--ghost" href="/cart">
                {t.cart.viewCart}
              </Link>
              <Link className="mc-btn mc-btn--main" href="/cart?step=2">
                {t.cart.checkout}
              </Link>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default MiniCart;
