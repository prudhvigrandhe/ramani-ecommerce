
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Return & Refund Policy",
  description:
    "Read Ramani's Return & Refund Policy covering eligible product complaints, verification and refunds.",
  alternates: {
    canonical: "/refund-policy",
  },
};

export default function RefundPolicyPage() {
  return (
    <main className="mx-auto max-w-4xl px-6 py-12">
      <div className="mb-10">
        <p className="text-sm font-semibold uppercase tracking-[0.25em] text-[#5B214B]">
          Ramani
        </p>

        <h1 className="mt-3 text-4xl font-bold">
          Return & Refund Policy
        </h1>

        <p className="mt-3 text-gray-500">
          Last updated: December 2026
        </p>
      </div>

      <div className="space-y-10 leading-7 text-gray-700">
        <section>
          <h2 className="mb-3 text-2xl font-semibold text-gray-900">
            1. General Return Policy
          </h2>
          <p>
            Ramani does not accept returns or exchanges for reasons
            such as change of mind, size or fit preferences, colour
            preferences, or styling preferences.
          </p>
          <p className="mt-3">
            Customers are encouraged to carefully review product
            descriptions, images, available sizes and other details
            before placing an order.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-2xl font-semibold text-gray-900">
            2. Damaged, Defective or Incorrect Products
          </h2>
          <p>
            If a customer receives a damaged, defective or incorrect
            product, they may contact Ramani to report the issue.
          </p>
          <p className="mt-3">
            Customers should report such issues within 48 hours of
            delivery and provide their order number along with
            photographs or videos showing the issue, where available.
          </p>
          <p className="mt-3">
            Each complaint will be reviewed and verified before a
            resolution is provided.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-2xl font-semibold text-gray-900">
            3. Verification and Approval
          </h2>
          <p>
            Ramani may request additional information or photographs
            to verify a reported issue.
          </p>
          <p className="mt-3">
            If a complaint is verified and approved, the customer
            will be eligible for a refund in accordance with this
            policy and applicable law.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-2xl font-semibold text-gray-900">
            4. Return Shipping
          </h2>
          <p>
            If Ramani approves a return due to a damaged, defective
            or incorrect product, Ramani will bear the applicable
            return shipping cost.
          </p>
          <p className="mt-3">
            Customers should contact Ramani and receive instructions
            before sending any product back.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-2xl font-semibold text-gray-900">
            5. Refund Process
          </h2>
          <p>
            Approved refunds will be processed to the original
            payment method used for the order.
          </p>
          <p className="mt-3">
            Refund processing will begin after the complaint has
            been verified and any applicable return or inspection
            requirements have been completed.
          </p>
          <p className="mt-3">
            The time taken for the refund to appear in the customer&apos;s
            account may depend on the bank or payment provider.
          </p>
          <p className="mt-3">
            Ramani does not provide store credit or replacement
            products as the default resolution under this policy.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-2xl font-semibold text-gray-900">
            6. Order Cancellation Refunds
          </h2>
          <p>
            Refunds for eligible cancelled orders that have already
            been paid online will be processed to the original
            payment method.
          </p>
          <p className="mt-3">
            Please refer to our{" "}
            <Link
              href="/cancellation-policy"
              className="font-semibold text-[#5B214B] hover:underline"
            >
              Cancellation Policy
            </Link>{" "}
            for further details.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-2xl font-semibold text-gray-900">
            7. Customer Rights
          </h2>
          <p>
            Nothing in this policy is intended to limit or exclude
            any rights or remedies available to customers under
            applicable consumer protection laws.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-2xl font-semibold text-gray-900">
            8. Contact and Grievance Support
          </h2>
          <p>
            For return or refund complaints, customers may contact
            Ramani using the details below.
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
          <p className="mt-3">
            Please include your order number and relevant photographs
            when reporting a product issue.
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
