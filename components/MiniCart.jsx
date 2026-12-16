"use client";
import Image from "@/components/ui/AppImage";
import Link from "next/link";
import React, { useContext } from "react";
import useCart from "@/hooks/client/useCart";
import { IoIosCloseCircle } from "react-icons/io";
import useTranslate from "@/Contexts/useTranslation";
import { mainContext } from "@/Contexts/mainContext";

function MiniCart() {
  const { carts, getItemPrice, grandTotal, removeItem } = useCart();
  const { locale } = useContext(mainContext);
  const t = useTranslate();
  const currency = locale === "AR" ? "ج.م" : "L.E";

  return (
    <div className="cartMenu menu backdrop-blur">
      {carts.length === 0 ? (
        <>
          <h4 className="top forEmpety">{t.cart.emptyCart}</h4>
          <p>{t.cart.emptyMessage}</p>
        </>
      ) : (
        <>
          <h4 className="top">
            {t.cart.itemsInCart.replace("{count}", carts.length)}
          </h4>
          <div className="holder">
            {carts.map((item) => (
              <div key={item?.id} className="item">
                <Image
                  src={item?.images[0]}
                  alt={item?.name}
                  width={64}
                  height={60}
                />
                <div className="info">
                  <Link className="ellipsis" href={`/marketplace/${item?.id}`}>
                    {item?.name}
                  </Link>

                  <div className="price-holder">
                    <p className={item?.sale > 0 ? "on-sale" : "regular-price"}>
                      <span className="new-price">
                        {getItemPrice(item).toFixed(2)} {currency}
                      </span>
                      {item?.sale > 0 && (
                        <span className="discount">
                          -{item?.sale}% {t.cart.discount}
                        </span>
                      )}
                    </p>
                    <span className="qty">
                      {t.cart.quantityLabel} x{item?.quantity}
                    </span>
                  </div>
                </div>
                <IoIosCloseCircle
                  className="remove"
                  onClick={() => removeItem(item?.id)}
                />
              </div>
            ))}
          </div>

          <div className="total">
            <span>{t.cart.totalPrice}</span>
            <strong>
              {grandTotal.toFixed(2)} {currency}
            </strong>
          </div>
          <div className="btns">
            <Link className="main-button forcart" href={`/cart`}>
              {t.cart.viewCart}
            </Link>
            <Link className="main-button" href={`/cart?step=2`}>
              {t.cart.checkout}
            </Link>
          </div>
        </>
      )}
    </div>
  );
}

export default MiniCart;
