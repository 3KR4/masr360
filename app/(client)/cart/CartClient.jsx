"use client";
import Image from "@/components/ui/AppImage";
import React, {
  useState,
  useContext,
  useMemo,
  useEffect,
  useRef,
  useCallback,
  Suspense,
} from "react";
import { useRouter, useSearchParams } from "next/navigation";
import "@/styles/pages/cart.css";
import "@/styles/pages/tables.css";
import {
  FaTrashAlt,
  FaRoad,
  FaHome,
  FaCity,
  FaMapMarkedAlt,
  FaCheckCircle,
  FaCheck,
  FaMoneyBillWave,
  FaCreditCard,
  FaWallet,
} from "react-icons/fa";
import { SiContactlesspayment } from "react-icons/si";
import { FaCircleCheck } from "react-icons/fa6";
import { IoCloseCircleSharp } from "react-icons/io5";
import DisplayPrice from "@/components/DisplayPrice";
import { CircleAlert } from "lucide-react";
import { useForm } from "react-hook-form";
import "@/styles/forms.css";
import useCart from "@/hooks/client/useCart";
import { useAuth } from "@/Contexts/AuthContext";
import { createOrder } from "@/services/orders/orders.service";
import { EGYPT_CITIES } from "@/constants/egyptCities";
import SelectOptions from "@/components/dashboard/forms/SelectOptions";
import { SlLocationPin } from "react-icons/sl";
import { MdRemoveShoppingCart } from "react-icons/md";
import Link from "next/link";
import { mainContext } from "@/Contexts/mainContext";
import useTranslate from "@/Contexts/useTranslation";
import useRequireAuth from "@/hooks/client/useRequireAuth";
import { goToLogin } from "@/utils/loginRedirect";
import MainTitle from "@/components/ui/MainTitle";

// Step slugs kept in the URL (?step=...) so a refresh lands on the same step
const STEP_SLUGS = ["cart", "details", "payment"];
// Older links still use ?step=2 / ?checkout=true for the details step
const parseStep = (searchParams) => {
  const raw = (searchParams.get("step") || "").toLowerCase();
  const checkout =
    searchParams.get("Checkout") || searchParams.get("checkout");
  if (raw === "payment" || raw === "3") return 2;
  if (raw === "details" || raw === "checkout" || raw === "2") return 1;
  if (checkout === "true") return 1;
  return 0;
};

// Must match the .step-pane.leaving animation duration in cart.css
const STEP_EXIT_MS = 320;

// Delivery details survive refreshes (per tab, per account) until an order
// is placed. Only address fields live here: never payment data.
const DETAILS_FIELDS = ["city", "street", "home", "fullAddress", "googleMapsLink"];
const DETAILS_DEFAULTS = {
  city: "",
  street: "",
  home: "",
  fullAddress: "",
  googleMapsLink: "",
  instructions: "",
};
const detailsStorageKey = (userId) => `m360:checkout-details:${userId}`;
const pickDetails = (values = {}) =>
  Object.keys(DETAILS_DEFAULTS).reduce((acc, key) => {
    acc[key] = typeof values[key] === "string" ? values[key] : "";
    return acc;
  }, {});

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

function Cart() {
  // Account-only page: guests go to login and come back here afterwards
  useRequireAuth({ page: true });
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuthenticated, user } = useAuth();
  const userId = user?._id || user?.id || null;
  const { screenSize, locale } = useContext(mainContext);
  const t = useTranslate();
  const currency = locale === "AR" ? "ج.م" : "L.E";
  const SHIPPING_FEE = 80;

  const {
    carts,
    loading,
    updateQuantity,
    removeItem,
    clearAll,
    getItemPrice,
    getTotalPrice,
    grandTotal,
  } = useCart();

  const totalAmount = useMemo(() => {
    return carts.length > 0 ? grandTotal + SHIPPING_FEE : 0;
  }, [carts.length, grandTotal, SHIPPING_FEE]);
  const {
    register,
    formState: { errors },
    trigger,
    getValues,
    setValue,
    watch,
    reset,
    clearErrors,
  } = useForm({
    mode: "onChange",
    reValidateMode: "onChange",
    defaultValues: DETAILS_DEFAULTS,
  });

  const cityOptions = useMemo(() => {
    return EGYPT_CITIES.map((c) => ({
      id: c.value,
      name: locale === "AR" ? c.labelAr : c.labelEn,
      value: c.value,
    }));
  }, [locale]);

  const currentCityValue = watch("city");
  const selectedCity = useMemo(() => {
    if (!currentCityValue) return null;
    return cityOptions.find((c) => c.value === currentCityValue) || null;
  }, [currentCityValue, cityOptions]);

  // All rules live here and are registered up front, so the details are
  // validated even when the user refreshes straight onto the payment step
  // (the inputs are not mounted there).
  const detailsRules = useMemo(
    () => ({
      city: { required: t.cart.cityRequired },
      street: {
        required: t.cart.streetRequired,
        validate: (v) => !!v?.trim() || t.cart.streetRequired,
      },
      home: {
        required: t.cart.homeRequired,
        validate: (v) => !!v?.trim() || t.cart.homeRequired,
      },
      fullAddress: {
        required: t.cart.fullAddressRequired,
        validate: (v) => !!v?.trim() || t.cart.fullAddressRequired,
      },
      googleMapsLink: {
        validate: (val) => {
          if (!val || !val.trim()) return true;
          const trimmed = val.trim();
          const urlPattern =
            /^(https?:\/\/)?([a-zA-Z0-9]([a-zA-Z0-9-]*[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}(\/.*)?$/;
          if (!urlPattern.test(trimmed)) {
            return t.cart.googleMapsLinkInvalid;
          }
          try {
            new URL(
              trimmed.startsWith("http://") || trimmed.startsWith("https://")
                ? trimmed
                : `https://${trimmed}`
            );
            return true;
          } catch {
            return t.cart.googleMapsLinkInvalid;
          }
        },
      },
    }),
    [t]
  );

  // Re-run after the stored details are restored: reset() drops registrations
  const [detailsRestored, setDetailsRestored] = useState(false);
  useEffect(() => {
    DETAILS_FIELDS.forEach((name) => register(name, detailsRules[name]));
  }, [register, detailsRules, detailsRestored]);

  // ---- Restore / save the delivery details (sessionStorage) ----
  useEffect(() => {
    if (!userId || detailsRestored) return;
    try {
      const saved = JSON.parse(
        window.sessionStorage.getItem(detailsStorageKey(userId)) || "null"
      );
      if (saved) reset({ ...DETAILS_DEFAULTS, ...pickDetails(saved) });
    } catch {
      /* storage blocked or corrupted: start empty */
    }
    setDetailsRestored(true);
  }, [userId, detailsRestored, reset]);

  useEffect(() => {
    if (!detailsRestored || !userId) return;
    const sub = watch((values) => {
      try {
        window.sessionStorage.setItem(
          detailsStorageKey(userId),
          JSON.stringify(pickDetails(values))
        );
      } catch {
        /* quota / private mode: persistence is best effort */
      }
    });
    return () => sub.unsubscribe();
  }, [detailsRestored, userId, watch]);

  const clearSavedDetails = useCallback(() => {
    if (!userId) return;
    try {
      window.sessionStorage.removeItem(detailsStorageKey(userId));
    } catch {}
  }, [userId]);

  // ---- Steps (kept in the URL) + transition ----
  const [currentStep, setCurrentStep] = useState(() => parseStep(searchParams));
  const [stepDir, setStepDir] = useState(null); // null = first paint
  const [leaving, setLeaving] = useState(false);
  const leavingRef = useRef(false);
  const exitTimer = useRef(null);
  const stepTopRef = useRef(null);

  useEffect(() => () => clearTimeout(exitTimer.current), []);

  // Mirror the step into ?step= without a navigation, so a refresh restores it
  useEffect(() => {
    const url = new URL(window.location.href);
    const slug = STEP_SLUGS[currentStep];
    url.searchParams.delete("Checkout");
    url.searchParams.delete("checkout");
    // Step 1 keeps the clean /cart URL
    if (currentStep === 0) url.searchParams.delete("step");
    else url.searchParams.set("step", slug);
    if (url.href === window.location.href) return;
    window.history.replaceState(window.history.state, "", url);
  }, [currentStep]);

  const scrollToSteps = () => {
    const el = stepTopRef.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - 120;
    if (window.scrollY > top) {
      window.scrollTo({
        top: Math.max(0, top),
        behavior: prefersReducedMotion() ? "auto" : "smooth",
      });
    }
  };

  const changeStep = (idx) => {
    if (idx === currentStep || idx < 0 || idx > 2) return;
    if (leavingRef.current) return;
    const dir = idx > currentStep ? "next" : "prev";
    scrollToSteps();

    if (prefersReducedMotion()) {
      setStepDir(dir);
      setCurrentStep(idx);
      return;
    }

    leavingRef.current = true;
    setStepDir(dir);
    setLeaving(true);
    exitTimer.current = setTimeout(() => {
      setCurrentStep(idx);
      setLeaving(false);
      leavingRef.current = false;
    }, STEP_EXIT_MS);
  };

  const validateDetails = (focus = true) =>
    trigger(DETAILS_FIELDS, { shouldFocus: focus });

  // Refreshed on the payment step with incomplete details: back to details
  const guardChecked = useRef(false);
  useEffect(() => {
    if (guardChecked.current || !detailsRestored || loading) return;
    if (carts.length === 0) return;
    guardChecked.current = true;
    if (currentStep !== 2) return;
    const values = getValues();
    const missing = ["city", "street", "home", "fullAddress"].some(
      (k) => !values[k]?.trim?.()
    );
    if (missing) setCurrentStep(1);
  }, [detailsRestored, loading, carts.length, currentStep, getValues]);

  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [orderError, setOrderError] = useState(null);

  const goToStep = async (target) => {
    if (target === currentStep || leavingRef.current) return;
    if (target < currentStep) {
      changeStep(target);
      return;
    }
    // Moving forward: the details must be valid before payment
    if (target === 2) {
      if (currentStep === 0) {
        const ok = await trigger(DETAILS_FIELDS);
        if (!ok) {
          clearErrors();
          changeStep(1);
          return;
        }
      } else {
        const ok = await validateDetails();
        if (!ok) return;
      }
      setOrderError(null);
    }
    changeStep(target);
  };

  const nextStep = () => goToStep(currentStep + 1);
  const prevStep = () => goToStep(currentStep - 1);

  const handlePlaceOrder = async () => {
    if (!isAuthenticated) {
      goToLogin(router);
      return;
    }

    if (submittingOrder) return;
    const isValid = await trigger(DETAILS_FIELDS);
    if (!isValid) {
      changeStep(1);
      return;
    }

    const values = getValues();
    setSubmittingOrder(true);
    setOrderError(null);

    try {
      const mapLink = values.googleMapsLink?.trim();
      const formattedMapLink = mapLink
        ? mapLink.startsWith("http://") || mapLink.startsWith("https://")
          ? mapLink
          : `https://${mapLink}`
        : `https://maps.google.com/?q=${encodeURIComponent(values.city)}`;

      const payload = {
        location: {
          nearMetro: false,
          nearmetro: false,
          street: values.street?.trim(),
          fullAddress: values.fullAddress?.trim(),
          home: values.home?.trim(),
          city: values.city,
          googleMapsLink: formattedMapLink,
        },
        paymentMethod: "cash",
      };

      const res = await createOrder(payload);
      const newOrderId =
        res?.data?._id ||
        res?.data?.id ||
        res?._id ||
        res?.id ||
        "";
      // Keep the loader up so the emptied cart doesn't flash before redirect
      setOrderPlaced(true);
      clearSavedDetails();
      await clearAll();
      if (newOrderId) {
        router.push(`/order-success?orderId=${newOrderId}`);
      } else {
        router.push("/order-success");
      }
    } catch (err) {
      console.error("Order creation failed:", err);
      const errMsg =
        err.response?.data?.message ||
        err.response?.data?.errors?.[0]?.msg ||
        t.cart.orderFailed;
      setOrderError(errMsg);
      setOrderPlaced(false);
    } finally {
      setSubmittingOrder(false);
    }
  };

  const renderStep1 = () => (
    <div className="table-container">
      <div className="table-header">
        {screenSize !== "small" ? (
          <>
            <div className="header-item details">{t.cart.productDetails}</div>
            <div className="header-item">{t.cart.price}</div>
            <div className="header-item">{t.cart.quantity}</div>
            <div className="header-item">{t.cart.remove}</div>
          </>
        ) : (
          <div className="header-item" style={{ fontSize: "17px" }}>
            {t.cart.cartItems}
          </div>
        )}
      </div>

      <div className="table-items">
        {carts.map((item, i) => {
          return (
            <div
              key={item.id}
              className="table-item"
              style={{ "--i": Math.min(i, 8) }}
            >
              <div className="holder">
                <Link href={`/marketplace/${item.id}`} className="item-image">
                  <Image
                    src={item.images[0]}
                    alt={item.name}
                    fill sizes="120px"
                    className="product-image"
                  />
                </Link>

                <div className="item-details">
                  <Link href={`/marketplace/${item.id}`} className="item-name">
                    {item.name}
                  </Link>
                  {screenSize !== "small" && (
                    <>
                      <Link href={`/marketplace/${item.id}`} className="link">
                         {item.category?.translations?.[locale]?.name || item.categoryName}
                      </Link>
                      <div className="item-availability">
                        <div className="hold">
                          {t.marketplace.availability}:{" "}
                          {item.stock > 0 ? (
                            <span className="in">
                              <FaCircleCheck /> {t.marketplace.in_stock}
                            </span>
                          ) : (
                            <span className="out">
                              <IoCloseCircleSharp /> {t.marketplace.out_of_stock}
                            </span>
                          )}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>

              <div className="item-price">
                <DisplayPrice
                  price={item?.price}
                  sale={item?.sale}
                  stock={item?.stock}
                  qty={item?.quantity}
                  priceLabel={t.cart.price}
                  saleLabel={t.cart.sale}
                  outOfStockLabel={t.cart.outOfStock}
                  lastPriceLabel={t.cart.lastPrice}
                  discountLabel={t.cart.discount}
                />
              </div>
              <div className="item-quantity">
                <div className="quantity-controls">
                  <button
                    onClick={() => updateQuantity(item.id, item.quantity - 1)}
                    className="quantity-btn"
                  >
                    -
                  </button>
                  <span className="quantity-number">{item.quantity}</span>
                  <button
                    onClick={() => updateQuantity(item.id, item.quantity + 1)}
                    className="quantity-btn"
                    disabled={item.quantity >= item.stock}
                  >
                    +
                  </button>
                  {screenSize == "small" && (
                    <div className="item-remove">
                      <button
                        onClick={() => removeItem(item.id)}
                        className="remove-btn"
                      >
                        <FaTrashAlt />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {screenSize !== "small" && (
                <div className="item-remove">
                  <button
                    onClick={() => removeItem(item.id)}
                    className="remove-btn"
                  >
                    <FaTrashAlt />
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="order-information">
      <div className="form-section">
        <h3 className="section-title">{t.cart.orderInformation}</h3>

        <SelectOptions
          label={t.cart.city}
          className="city-select-options"
          placeholder={t.cart.selectCity}
          options={cityOptions}
          value={selectedCity}
          onChange={(item) => {
            setValue("city", item.value, { shouldValidate: true });
            clearErrors("city");
          }}
          error={errors.city?.message}
        />

        <div className="rowHolder">
          <div className="box forInput">
            <label htmlFor="street">{t.cart.street}</label>
            <div className="inputHolder">
              <div className="holder">
                <FaRoad />
                <input
                  type="text"
                  id="street"
                  autoComplete="address-line1"
                  {...register("street", detailsRules.street)}
                  placeholder={t.cart.streetPlaceholder}
                />
              </div>
              {errors.street && (
                <span className="error">
                  <CircleAlert size={14} />
                  {errors.street.message}
                </span>
              )}
            </div>
          </div>

          <div className="box forInput">
            <label htmlFor="home">{t.cart.home}</label>
            <div className="inputHolder">
              <div className="holder">
                <FaHome />
                <input
                  type="text"
                  id="home"
                  autoComplete="address-line2"
                  {...register("home", detailsRules.home)}
                  placeholder={t.cart.homePlaceholder}
                />
              </div>
              {errors.home && (
                <span className="error">
                  <CircleAlert size={14} />
                  {errors.home.message}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="rowHolder">
          <div className="box forInput">
            <label htmlFor="fullAddress">{t.cart.fullAddress}</label>
            <div className="inputHolder">
              <div className="holder">
                <SlLocationPin />
                <input
                  type="text"
                  id="fullAddress"
                  autoComplete="street-address"
                  {...register("fullAddress", detailsRules.fullAddress)}
                  placeholder={t.cart.fullAddressPlaceholder}
                />
              </div>
              {errors.fullAddress && (
                <span className="error">
                  <CircleAlert size={14} />
                  {errors.fullAddress.message}
                </span>
              )}
            </div>
          </div>

          <div className="box forInput">
            <label htmlFor="googleMapsLink">{t.cart.googleMapsLink}</label>
            <div className="inputHolder">
              <div className="holder">
                <FaMapMarkedAlt />
                <input
                  type="text"
                  id="googleMapsLink"
                  inputMode="url"
                  {...register("googleMapsLink", detailsRules.googleMapsLink)}
                  placeholder={t.cart.googleMapsLinkPlaceholder}
                />
              </div>
              {errors.googleMapsLink && (
                <span className="error">
                  <CircleAlert size={14} />
                  {errors.googleMapsLink.message}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="box forInput">
          <label htmlFor="instructions">{t.cart.deliveryInstructions}</label>
          <div className="inputHolder">
            <div className="holder">
              <textarea
                id="instructions"
                rows={4}
                maxLength={500}
                {...register("instructions")}
                placeholder={t.cart.instructionsPlaceholder}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="summary-section">
        <h3 className="section-title">{t.cart.orderSummary}</h3>

        <div className="summary-items">
          {carts.map((item) => {
            const totalPrice = getTotalPrice(item);
            return (
              <div key={item.id} className="summary-item">
                <div className="summary-item-image">
                  <Image
                    src={item.images[0]}
                    alt={item.name}
                    width={50}
                    height={50}
                    className="product-image"
                  />
                </div>
                <div className="summary-item-details">
                  <h4 className="summary-item-name">{item.name}</h4>
                  <p className="summary-item-quantity">
                    {t.cart.quantityLabel} x{item.quantity}
                  </p>
                </div>
                <div className="summary-item-price">
                  {totalPrice.toFixed(2)} {currency}
                </div>
              </div>
            );
          })}
        </div>
        <div className="summary-total">
          <div className="total-line">
            <span>{t.cart.shipping}:</span>
            <span>{SHIPPING_FEE.toFixed(2)} {currency}</span>
          </div>
        </div>
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="payment-method">
      <h1 className="payment-title">{t.cart.paymentMethod}</h1>
      <p className="payment-subtitle">{t.cart.paymentIntegration}</p>

      {orderError && (
        <div
          className="checkout-error-banner"
          style={{ maxWidth: 750, margin: "1.5rem auto 0" }}
        >
          <CircleAlert />
          <span>{orderError}</span>
        </div>
      )}

      <div className="payment-methods-grid" role="radiogroup">
        <div
          className={`payment-card ${paymentMethod === "cash" ? "active" : ""}`}
          style={{ "--i": 0 }}
          onClick={() => setPaymentMethod("cash")}
          role="radio"
          aria-checked={paymentMethod === "cash"}
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setPaymentMethod("cash");
            }
          }}
        >
          <div className="payment-card-header">
            <FaMoneyBillWave className="payment-card-icon" />
            <span className="payment-card-badge active-badge">
              <FaCheckCircle style={{ marginInlineEnd: 4 }} />
              {t.cart.active || (locale === "AR" ? "مفعّل" : "Active")}
            </span>
          </div>
          <div className="payment-card-body">
            <h4>{t.cart.cashOnDelivery}</h4>
            <p>{t.cart.cashDesc}</p>
          </div>
        </div>

        <div className="payment-card disabled" style={{ "--i": 1 }}>
          <div className="payment-card-header">
            <FaCreditCard className="payment-card-icon" />
            <span className="payment-card-badge">{t.cart.comingSoon}</span>
          </div>
          <div className="payment-card-body">
            <h4>{t.cart.creditCard}</h4>
            <p>{t.cart.notAvailableYet}</p>
          </div>
          <span className="payment-tooltip">{t.cart.notAvailableYet}</span>
        </div>

        <div className="payment-card disabled" style={{ "--i": 2 }}>
          <div className="payment-card-header">
            <FaWallet className="payment-card-icon" />
            <span className="payment-card-badge">{t.cart.comingSoon}</span>
          </div>
          <div className="payment-card-body">
            <h4>{t.cart.vodafoneCash}</h4>
            <p>{t.cart.notAvailableYet}</p>
          </div>
          <span className="payment-tooltip">{t.cart.notAvailableYet}</span>
        </div>

        <div className="payment-card disabled" style={{ "--i": 3 }}>
          <div className="payment-card-header">
            <SiContactlesspayment className="payment-card-icon" />
            <span className="payment-card-badge">{t.cart.comingSoon}</span>
          </div>
          <div className="payment-card-body">
            <h4>{t.cart.instapay}</h4>
            <p>{t.cart.notAvailableYet}</p>
          </div>
          <span className="payment-tooltip">{t.cart.notAvailableYet}</span>
        </div>
      </div>
    </div>
  );

  const stepLabels = [t.cart.step1, t.cart.step2, t.cart.step3];
  const stepTitles = [
    t.cart.shoppingCart,
    t.cart.checkoutDetails,
    t.cart.paymentMethod,
  ];
  const paneClass = `step-pane ${stepDir ? `enter-${stepDir}` : "intro"} ${
    leaving ? `leaving leave-${stepDir}` : ""
  }`;

  return (
    <div className="cart">
      {loading || orderPlaced ? (
        <div className="error-page container">
          <div className="loader" />
        </div>
      ) : carts.length === 0 ? (
        <div className="error-page container">
          <MdRemoveShoppingCart />
          <h4>{t.cart.emptyCart}</h4>
          <p>{t.cart.emptyMessage}</p>
          <Link href={`/marketplace`} className={`main-button`}>
            {t.cart.exploreMarketplace}
          </Link>
        </div>
      ) : (
        <>
          <div className="title-holder pages container">
            <MainTitle as="h1">
              <span
                key={currentStep}
                className={`cart-title-text ${leaving ? "leaving" : ""}`}
              >
                {stepTitles[currentStep]}
              </span>
            </MainTitle>
          </div>

          <div className="container" ref={stepTopRef}>
            <nav className="checkout-progress" aria-label={stepTitles[currentStep]}>
              <ol
                className="progress-steps"
                style={{ "--progress": currentStep / 2 }}
              >
                {stepLabels.map((label, idx) => {
                  const state =
                    idx < currentStep
                      ? "done"
                      : idx === currentStep
                      ? "current"
                      : "upcoming";
                  return (
                    <li key={idx}>
                      <button
                        type="button"
                        className={`progress-step ${
                          idx <= currentStep ? "active" : ""
                        } ${state}`}
                        aria-current={idx === currentStep ? "step" : undefined}
                        disabled={leaving}
                        onClick={() => goToStep(idx)}
                      >
                        <span className="step-number">
                          {state === "done" ? <FaCheck /> : idx + 1}
                        </span>
                        <span className="step-label">{label}</span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </nav>

            <div className="step-content">
              <div key={currentStep} className={paneClass}>
                {currentStep === 0 && renderStep1()}
                {currentStep === 1 && renderStep2()}
                {currentStep === 2 && renderStep3()}
              </div>
            </div>

            <div
              className={`checkout-navigation ${
                currentStep === 2 ? "is-payment" : ""
              }`}
            >
              <button
                type="button"
                disabled={currentStep === 0 || leaving || submittingOrder}
                className={`nav-btn main-button prev-btn back-light-animation ${
                  currentStep === 0 ? "is-hidden" : ""
                }`}
                onClick={prevStep}
              >
                {t.cart.previous}
              </button>
              {currentStep > 0 && (
                <div className="navigation-total">
                  <span className="total-label">{t.cart.total}:</span>
                  <span className="total-amount">
                    {totalAmount.toFixed(2)} {currency}
                  </span>
                </div>
              )}
              {currentStep === 2 ? (
                <button
                  type="button"
                  disabled={submittingOrder || leaving}
                  aria-busy={submittingOrder}
                  className={`nav-btn main-button place-order-btn back-light-animation ${
                    submittingOrder ? "is-loading" : ""
                  }`}
                  onClick={handlePlaceOrder}
                >
                  {submittingOrder ? (
                    <>
                      <span className="btn-spinner" aria-hidden="true" />
                      <span>{t.cart.placingOrder}</span>
                    </>
                  ) : (
                    <>
                      <FaCheckCircle />
                      <span>{t.cart.placeOrder}</span>
                    </>
                  )}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={leaving}
                  className={`nav-btn main-button next-btn back-light-animation`}
                  onClick={nextStep}
                >
                  {t.cart.next}
                </button>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default function CartClient() {
  return (
    <Suspense
      fallback={
        <div className="cart">
          <div className="error-page container">
            <div className="loader" />
          </div>
        </div>
      }
    >
      <Cart />
    </Suspense>
  );
}
