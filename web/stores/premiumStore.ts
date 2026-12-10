"use client";

import { create } from "zustand";

import type {
  CreatorPremium,
  PremiumAccess,
  PurchaseState,
} from "@/lib/premium/types";

interface PremiumStore {
  premiums: CreatorPremium[];
  selectedPremium: CreatorPremium | null;

  access: Record<number, PremiumAccess>;

  purchaseState: PurchaseState;

  error: string | null;

  setPremiums: (premiums: CreatorPremium[]) => void;

  setSelectedPremium: (
    premium: CreatorPremium | null
  ) => void;

  setAccess: (
    premiumId: number,
    access: PremiumAccess
  ) => void;

  setPurchaseState: (
    state: PurchaseState
  ) => void;

  setError: (
    error: string | null
  ) => void;

  clearPurchase: () => void;

  reset: () => void;
}

export const usePremiumStore = create<PremiumStore>(
  (set) => ({
    premiums: [],
    selectedPremium: null,
    access: {},
    purchaseState: "idle",
    error: null,

    setPremiums: (premiums) =>
      set({ premiums }),

    setSelectedPremium: (selectedPremium) =>
      set({ selectedPremium }),

    setAccess: (premiumId, access) =>
      set((state) => ({
        access: {
          ...state.access,
          [premiumId]: access,
        },
      })),

    setPurchaseState: (purchaseState) =>
      set({ purchaseState }),

    setError: (error) =>
      set({ error }),

    clearPurchase: () =>
      set({
        purchaseState: "idle",
        error: null,
      }),

    reset: () =>
      set({
        premiums: [],
        selectedPremium: null,
        access: {},
        purchaseState: "idle",
        error: null,
      }),
  })
);