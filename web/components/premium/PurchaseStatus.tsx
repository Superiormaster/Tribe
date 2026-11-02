"use client";

import type { PurchaseState } from "@/hooks/premium/usePremiumPurchase";

interface PurchaseStatusProps {
state: PurchaseState;
error?: string | null;
onRetry?: () => void;
}

export default function PurchaseStatus({
state,
error,
onRetry,
}: PurchaseStatusProps) {
if (state === "idle") {
return null;
}

if (state === "creating") {
return (
<div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
<p className="text-sm font-medium text-gray-900">
Preparing your purchase...
</p>
<p className="mt-1 text-xs text-gray-500">
Please wait while we prepare your payment.
</p>
</div>
);
}

if (state === "checkout") {
return (
<div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
<p className="text-sm font-medium text-blue-900">
Payment ready
</p>
<p className="mt-1 text-xs text-blue-700">
Continue with the secure payment checkout.
</p>
</div>
);
}

if (state === "verifying") {
return (
<div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
<p className="text-sm font-medium text-amber-900">
Verifying payment...
</p>
<p className="mt-1 text-xs text-amber-700">
Your payment is being confirmed. Please don't close the page.
</p>
</div>
);
}

if (state === "success") {
return (
<div className="rounded-xl border border-green-200 bg-green-50 p-4">
<p className="text-sm font-semibold text-green-900">
Payment successful
</p>
<p className="mt-1 text-xs text-green-700">
Your premium access has been confirmed.
</p>
</div>
);
}

if (state === "failed") {
return (
<div className="rounded-xl border border-red-200 bg-red-50 p-4">
<p className="text-sm font-semibold text-red-900">
Payment could not be completed
</p>

    {error && (
      <p className="mt-1 text-xs text-red-700">
        {error}
      </p>
    )}

    {onRetry && (
      <button
        type="button"
        onClick={onRetry}
        className="mt-3 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-700"
      >
        Try again
      </button>
    )}
  </div>
);

}

return null;
}