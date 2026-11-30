
"use client";

import { useState } from "react";

export default function OrderSuccessCopy({
  orderNumber,
}: {
  orderNumber: string;
}) {
  const [copied, setCopied] = useState(false);

  async function copyOrderNumber() {
    try {
      await navigator.clipboard.writeText(orderNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={copyOrderNumber}
      className="mt-3 rounded-lg border border-[#5B214B] px-4 py-2 text-sm font-medium text-[#5B214B] hover:bg-[#5B214B]/5"
    >
      {copied ? "Copied!" : "Copy Order Number"}
    </button>
  );
}
