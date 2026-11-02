"use client";

import { create } from "zustand";

import type {
  CreatorPremium,
  PremiumAccess,
  PremiumPaymentVerification,
  PremiumCheckoutResponse,
} from "@/lib/premium/types";

type PurchaseState =
  | "idle"
  | "creating"
  | "checkout"
  | "verifying"
  | "success"
  | "failed";

interface PremiumStore {
  premiums: CreatorPremium[];
  selectedPremium: CreatorPremium | null;

  access: Record<number, PremiumAccess>;

  purchaseState: PurchaseState;

  checkout: PremiumCheckoutResponse | null;

  verification: PremiumPaymentVerification | null;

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

  setCheckout: (
    checkout: PremiumCheckoutResponse | null
  ) => void;

  setVerification: (
    verification: PremiumPaymentVerification | null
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

    checkout: null,

    verification: null,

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

    setCheckout: (checkout) =>
      set({ checkout }),

    setVerification: (verification) =>
      set({ verification }),

    setError: (error) =>
      set({ error }),

    clearPurchase: () =>
      set({
        purchaseState: "idle",
        checkout: null,
        verification: null,
        error: null,
      }),

    reset: () =>
      set({
        premiums: [],
        selectedPremium: null,
        access: {},
        purchaseState: "idle",
        checkout: null,
        verification: null,
        error: null,
      }),
  })
);