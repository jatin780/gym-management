"use client";

import { useState } from "react";
import { CreditCard, ShieldCheck, X } from "lucide-react";

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (typeof window !== "undefined" && window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function RazorpayCheckoutButton({
  plan,
  prefill = {},
  buttonText,
  disabled = false,
  onSuccess,
  onError,
}) {
  const [loading, setLoading] = useState(false);
  const [demoModal, setDemoModal] = useState(null);

  async function startPayment() {
    setLoading(true);
    try {
      const res = await fetch("/api/payments/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan }),
      });
      const orderData = await res.json();
      if (!res.ok) {
        onError?.(orderData.error || "Could not initiate payment.");
        setLoading(false);
        return;
      }

      if (orderData.demoMode) {
        setDemoModal(orderData);
        setLoading(false);
        return;
      }

      const loaded = await loadRazorpayScript();
      if (!loaded) {
        onError?.("Failed to load Razorpay Checkout SDK.");
        setLoading(false);
        return;
      }

      const options = {
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency,
        name: "IronPulse Fitness Club",
        description: `${plan} Gym Membership`,
        order_id: orderData.orderId,
        prefill: {
          name: prefill.name || "",
          email: prefill.email || "",
          contact: prefill.phone || "",
        },
        theme: { color: "#f97316" },
        handler: function (response) {
          onSuccess?.({
            demoMode: false,
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
          });
        },
        modal: {
          ondismiss: function () {
            setLoading(false);
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", function (resp) {
        onError?.(resp.error?.description || "Payment failed.");
      });
      rzp.open();
      setLoading(false);
    } catch {
      onError?.("Network error initiating payment.");
      setLoading(false);
    }
  }

  function completeDemoPayment() {
    const order = demoModal;
    setDemoModal(null);
    onSuccess?.({
      demoMode: true,
      razorpay_order_id: order.orderId,
      razorpay_payment_id: `pay_demo_${Date.now()}`,
      razorpay_signature: "demo_signature",
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={startPayment}
        disabled={disabled || loading}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 py-3 text-sm font-bold text-slate-950 transition hover:bg-orange-400 disabled:opacity-60"
      >
        <CreditCard className="h-4 w-4" />
        {loading ? "Opening Payment..." : buttonText || `Pay Now (${plan})`}
      </button>

      {demoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-orange-400" />
                <h3 className="font-bold text-white">Razorpay Test Checkout</h3>
              </div>
              <button
                onClick={() => setDemoModal(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-2 text-sm text-slate-300">
              <p>
                <span className="text-slate-400">Merchant:</span> IronPulse Fitness Club
              </p>
              <p>
                <span className="text-slate-400">Plan:</span>{" "}
                <strong className="text-white">{demoModal.plan}</strong>
              </p>
              <p>
                <span className="text-slate-400">Order ID:</span>{" "}
                <span className="font-mono text-xs text-orange-400">
                  {demoModal.orderId}
                </span>
              </p>
              <p className="pt-2 text-2xl font-extrabold text-white">
                ₹{demoModal.amountInr?.toLocaleString("en-IN")}
              </p>
              <p className="rounded-lg bg-amber-500/10 p-2.5 text-xs text-amber-300">
                Running in Demo Checkout mode because <code>RAZORPAY_KEY_ID</code> is
                not set in <code>.env.local</code> yet.
              </p>
            </div>
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setDemoModal(null)}
                className="flex-1 rounded-xl border border-slate-700 py-2.5 text-sm font-semibold text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={completeDemoPayment}
                className="flex-1 rounded-xl bg-emerald-500 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400"
              >
                Simulate Payment Success
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
