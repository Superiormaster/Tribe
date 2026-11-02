import React from "react";
import {
Pressable,
StyleSheet,
Text,
View,
} from "react-native";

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
<View style={[styles.container, styles.neutral]}>
<Text style={styles.title}>
Preparing your purchase...
</Text>

    <Text style={styles.message}>
      Please wait while we prepare your payment.
    </Text>
  </View>
);

}

if (state === "checkout") {
return (
<View style={[styles.container, styles.info]}>
<Text style={[styles.title, styles.infoTitle]}>
Payment ready
</Text>

    <Text style={[styles.message, styles.infoMessage]}>
      Continue with the secure payment checkout.
    </Text>
  </View>
);

}

if (state === "verifying") {
return (
<View style={[styles.container, styles.warning]}>
<Text style={[styles.title, styles.warningTitle]}>
Verifying payment...
</Text>

    <Text style={[styles.message, styles.warningMessage]}>
      Your payment is being confirmed. Please don't close the page.
    </Text>
  </View>
);

}

if (state === "success") {
return (
<View style={[styles.container, styles.success]}>
<Text style={[styles.title, styles.successTitle]}>
Payment successful
</Text>

    <Text style={[styles.message, styles.successMessage]}>
      Your premium access has been confirmed.
    </Text>
  </View>
);

}

if (state === "failed") {
return (
<View style={[styles.container, styles.error]}>
<Text style={[styles.title, styles.errorTitle]}>
Payment could not be completed
</Text>

    {error ? (
      <Text style={[styles.message, styles.errorMessage]}>
        {error}
      </Text>
    ) : null}

    {onRetry ? (
      <Pressable
        onPress={onRetry}
        style={styles.retryButton}
      >
        <Text style={styles.retryText}>
          Try again
        </Text>
      </Pressable>
    ) : null}
  </View>
);

}

return null;
}

const styles = StyleSheet.create({
container: {
borderRadius: 12,
borderWidth: 1,
padding: 16,
},

neutral: {
backgroundColor: "#f9fafb",
borderColor: "#e5e7eb",
},

info: {
backgroundColor: "#eff6ff",
borderColor: "#bfdbfe",
},

warning: {
backgroundColor: "#fffbeb",
borderColor: "#fde68a",
},

success: {
backgroundColor: "#f0fdf4",
borderColor: "#bbf7d0",
},

error: {
backgroundColor: "#fef2f2",
borderColor: "#fecaca",
},

title: {
fontSize: 14,
fontWeight: "600",
color: "#111827",
},

message: {
marginTop: 4,
fontSize: 12,
lineHeight: 18,
color: "#6b7280",
},

infoTitle: {
color: "#1e3a8a",
},

infoMessage: {
color: "#1d4ed8",
},

warningTitle: {
color: "#78350f",
},

warningMessage: {
color: "#b45309",
},

successTitle: {
color: "#14532d",
},

successMessage: {
color: "#15803d",
},

errorTitle: {
color: "#7f1d1d",
},

errorMessage: {
color: "#b91c1c",
},

retryButton: {
alignSelf: "flex-start",
marginTop: 12,
borderRadius: 8,
backgroundColor: "#dc2626",
paddingHorizontal: 16,
paddingVertical: 9,
},

retryText: {
color: "#ffffff",
fontSize: 13,
fontWeight: "600",
},
});