"use client";

import { useEffect } from "react";
import { captureReferralCode } from "@/lib/referrals";

export default function ReferralCapture() {
  useEffect(() => {
    captureReferralCode();
  }, []);

  return null;
}