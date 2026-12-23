
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Cancellation Policy",
  description:
    "Read Ramani's Cancellation Policy covering order cancellation eligibility and refunds.",
  alternates: {
    canonical: "/cancellation-policy",
  },
};

export default function CancellationPolicyPage() {
  return (
    <main className="mx-auto max-w-4xl px-6 py-12">
      <div className="mb-10">
        <p className="text-sm font-semibold uppercase tracking-[0.25em] text-[#5B214B]">
          Ramani
        </p>

        <h1 className="mt-3 text-4xl font-bold">
          Cancellation Policy
        </h1>

        <p className="mt-3 text-gray-500">
          Last updated: December 2026
        </p>
      </div>

      <div className="space-y-10 leading-7 text-gray-700">
        <section>
          <h2 className="mb-3 text-2xl font-semibold text-gray-900">
            1. Customer Order Cancellation
          </h2>
          <p>
            Customers may request cancellation of an order before
            it has been shipped.
          </p>
          <p className="mt-3">
            Cancellation requests should be submitted as early as
            possible by contacting Ramani with the order number.
            Cancellation will be subject to the order&apos;s fulfilment
            status.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-2xl font-semibold text-gray-900">
            2. Orders That Have Been Shipped
          </h2>
          <p>
            Once an order has been shipped, cancellation through
            the Ramani website is ordinarily unavailable because
            the order may already be with the courier partner.
          </p>
          <p className="mt-3">
            This does not affect any rights or remedies available
            to customers under applicable consumer protection laws.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-2xl font-semibold text-gray-900">
            3. Refunds for Approved Cancellations
          </h2>
          <p>
            If an eligible prepaid order is successfully cancelled,
            Ramani will initiate a refund to the original payment
            method.
          </p>
          <p className="mt-3">
            The refund will correspond to the amount paid for the
            cancelled order.
          </p>
          <p className="mt-3">
            Once initiated, the time taken for the refund to appear
            in the customer&apos;s account may depend on the bank or
            payment provider.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-2xl font-semibold text-gray-900">
            4. Cancellation by Ramani
          </h2>
          <p>
            Ramani may need to cancel an order in exceptional
            circumstances, such as product unavailability or an
            operational issue that prevents fulfilment.
          </p>
          <p className="mt-3">
            If payment has already been received, Ramani will
            initiate a full refund to the original payment method.
          </p>
          <p className="mt-3">
            Customers will be informed about such cancellations
            using the contact information provided during checkout.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-2xl font-semibold text-gray-900">
            5. Refund Status
          </h2>
          <p>
            Customers may check their order and payment status
            through the My Orders section of the Ramani website.
          </p>
          <p className="mt-3">
            If a refund has been initiated but has not yet appeared
            in the customer&apos;s account, customers may contact Ramani
            for assistance.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-2xl font-semibold text-gray-900">
            6. Customer Rights
          </h2>
          <p>
            Nothing in this policy is intended to limit or exclude
            any rights or remedies available to customers under
            applicable consumer protection laws.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-2xl font-semibold text-gray-900">
            7. Contact and Grievance Support
          </h2>
          <p>
            For cancellation-related questions or complaints,
            customers may contact Ramani using the details below.
          </p>
          <p className="mt-3">
            <strong>Business:</strong> Ramani
            <br />
            <strong>Address:</strong> Kanaka Durga Colony,
            Nalgonda, 508001, Telangana, India
            <br />
            <strong>Grievance Officer:</strong> Sowmya
            <br />
            <strong>Email:</strong>{" "}
            <a
              href="mailto:ramaniclothing04@gmail.com"
              className="text-[#5B214B] hover:underline"
            >
              ramaniclothing04@gmail.com
            </a>
            <br />
            <strong>Phone:</strong> +91 7330682554
          </p>
        </section>
      </div>

      <div className="mt-12 border-t pt-8">
        <Link
          href="/"
          className="font-semibold text-[#5B214B] hover:underline"
        >
          ← Back to Ramani
        </Link>
      </div>
    </main>
  );
}
