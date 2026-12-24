import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

/**
 * The cart lives in the browser (localStorage) and holds only ids and
 * quantities. Prices, stock and totals always come back from the API, so a
 * stale or edited cart can never change what an order costs.
 */
const CartContext = createContext(null);
const STORAGE_KEY = 'dilal.cart.v1';

function readStored() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((line) => line && Number.isInteger(line.variantId) && line.quantity > 0)
      .map((line) => ({
        variantId: line.variantId,
        quantity: Math.min(10, line.quantity),
        grind: typeof line.grind === 'string' ? line.grind : null,
        slug: line.slug,
        name: line.name,
        variantLabel: line.variantLabel,
        priceCents: line.priceCents,
        image: line.image,
      }));
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const [lines, setLines] = useState(readStored);
  const [isOpen, setOpen] = useState(false);
  const [lastAdded, setLastAdded] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      /* private mode: cart just won't survive a reload */
    }
  }, [lines]);

  const add = useCallback((product, variant, grind, quantity = 1) => {
    setLines((current) => {
      const key = (l) => `${l.variantId}:${l.grind ?? ''}`;
      const incoming = {
        variantId: variant.id,
        quantity,
        grind: grind ?? null,
        slug: product.slug,
        name: product.name,
        variantLabel: variant.label,
        priceCents: variant.priceCents,
        image: product.image,
      };
      const existing = current.find((l) => key(l) === key(incoming));
      if (existing) {
        return current.map((l) =>
          key(l) === key(incoming) ? { ...l, quantity: Math.min(10, l.quantity + quantity) } : l
        );
      }
      return [...current, incoming];
    });
    setLastAdded({ product, variant });
    setOpen(true);
  }, []);

  const setQuantity = useCallback((variantId, grind, quantity) => {
    setLines((current) =>
      current
        .map((l) =>
          l.variantId === variantId && (l.grind ?? '') === (grind ?? '')
            ? { ...l, quantity: Math.min(10, Math.max(0, quantity)) }
            : l
        )
        .filter((l) => l.quantity > 0)
    );
  }, []);

  const remove = useCallback((variantId, grind) => {
    setLines((current) =>
      current.filter((l) => !(l.variantId === variantId && (l.grind ?? '') === (grind ?? '')))
    );
  }, []);

  const clear = useCallback(() => setLines([]), []);

  const value = useMemo(() => {
    const count = lines.reduce((n, l) => n + l.quantity, 0);
    const subtotalCents = lines.reduce((n, l) => n + l.quantity * (l.priceCents ?? 0), 0);
    return {
      lines,
      count,
      subtotalCents,
      add,
      setQuantity,
      remove,
      clear,
      isOpen,
      openCart: () => setOpen(true),
      closeCart: () => setOpen(false),
      lastAdded,
      payload: lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity, grind: l.grind })),
    };
  }, [lines, add, setQuantity, remove, clear, isOpen, lastAdded]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used inside CartProvider');
  return context;
}
