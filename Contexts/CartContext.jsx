"use client";
import React, { createContext, useContext, useMemo, useCallback, useEffect, useState } from "react";
import { useAuth } from "@/Contexts/AuthContext";
import * as cartService from "@/services/cart/cart.service";
import { normalizeCartItem } from "@/services/normalizers/productNormalizer";
import useRequireAuth from "@/hooks/client/useRequireAuth";

const CartContext = createContext(null);

export const CartProvider = ({ children }) => {
  const { isAuthenticated, user } = useAuth();
  // the id, not the user object: a new credits balance makes a new object, and
  // that must not reload the cart (its page would flash back to the loader)
  const userId = user?._id || user?.id;
  const [items, setItems] = useState([]);
  const [fetching, setFetching] = useState(false);
  // whose cart `items` holds. Until it is this user's, the cart is unknown, not
  // empty: the cart page must not flash "your cart is empty" on a refresh
  const [loadedFor, setLoadedFor] = useState(null);
  const loading = fetching || (isAuthenticated && loadedFor !== userId);
  // Guests are sent to login (and back) instead of firing a failing request
  const requireAuth = useRequireAuth();

  const fetchCart = useCallback(async () => {
    if (!isAuthenticated) {
      setItems([]);
      return;
    }
    setFetching(true);
    try {
      const cart = await cartService.getCart(userId);
      const rawItems = cart?.items || [];
      setItems(rawItems.map(normalizeCartItem));
    } catch (err) {
      console.error("Failed to fetch cart:", err);
      setItems([]);
    } finally {
      setFetching(false);
      setLoadedFor(userId);
    }
  }, [isAuthenticated, userId]);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  const addItem = useCallback(
    async (productId, quantity = 1) => {
      if (!requireAuth()) return false;
      try {
        const cart = await cartService.addToCart(productId, quantity);
        setItems((cart?.items || []).map(normalizeCartItem));
        return true;
      } catch (err) {
        console.error("Failed to add to cart:", err);
        return false;
      }
    },
    [requireAuth]
  );

  const updateQuantity = useCallback(
    async (productId, newQuantity) => {
      if (!requireAuth()) return;
      const current = items.find((i) => i.id === productId);
      if (!current) return;
      const delta = newQuantity - current.quantity;
      if (delta === 0) return;
      try {
        const cart = await cartService.updateCartItem(productId, delta);
        setItems((cart?.items || []).map(normalizeCartItem));
      } catch (err) {
        console.error("Failed to update cart item:", err);
      }
    },
    [items, requireAuth]
  );

  const removeItem = useCallback(async (productId) => {
    if (!requireAuth()) return;
    try {
      const cart = await cartService.removeCartItem(productId);
      setItems((cart?.items || []).map(normalizeCartItem));
    } catch (err) {
      console.error("Failed to remove cart item:", err);
    }
  }, [requireAuth]);

  const clearAll = useCallback(async () => {
    if (!requireAuth()) return;
    try {
      await cartService.clearCart();
      setItems([]);
    } catch (err) {
      console.error("Failed to clear cart:", err);
    }
  }, [requireAuth]);

  const getItemPrice = useCallback((item) => {
    return item.sale > 0 ? item.price * (1 - item.sale / 100) : item.price;
  }, []);

  const getTotalPrice = useCallback(
    (item) => {
      return item.quantity * getItemPrice(item);
    },
    [getItemPrice]
  );

  const grandTotal = useMemo(() => {
    return items.reduce((total, item) => total + getTotalPrice(item), 0);
  }, [items, getTotalPrice]);

  const isInCart = useCallback(
    (productId) => items.some((item) => item.id === productId),
    [items]
  );

  const value = useMemo(
    () => ({
      carts: items,
      items,
      loading,
      setCarts: setItems,
      addItem,
      updateQuantity,
      removeItem,
      clearAll,
      getItemPrice,
      getTotalPrice,
      grandTotal,
      isInCart,
      refetch: fetchCart,
    }),
    [
      items,
      loading,
      addItem,
      updateQuantity,
      removeItem,
      clearAll,
      getItemPrice,
      getTotalPrice,
      grandTotal,
      isInCart,
      fetchCart,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within CartProvider");
  }
  return ctx;
};
