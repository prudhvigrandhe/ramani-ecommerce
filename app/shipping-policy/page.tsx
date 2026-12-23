
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Shipping Policy",
  description:
    "Read Ramani&apos;s Shipping Policy covering order processing, dispatch timelines, delivery across India and shipping charges.",
  alternates: {
    canonical: "/shipping-policy",
  },
};

export default function ShippingPolicyPage() {
  return (
    <main className="mx-auto max-w-4xl px-6 py-12">
      <div className="mb-10">
        <p className="text-sm font-semibold uppercase tracking-[0.25em] text-[#5B214B]">
          Ramani
        </p>

        <h1 className="mt-3 text-4xl font-bold">
          Shipping Policy
        </h1>

        <p className="mt-3 text-gray-500">
          Last updated: December 2026
        </p>
      </div>

      <div className="space-y-10 leading-7 text-gray-700">
        <section>
          <h2 className="mb-3 text-2xl font-semibold text-gray-900">
            1. Shipping Coverage
          </h2>
          <p>
            Ramani currently ships orders across India. Delivery
            availability may depend on the serviceability of the
            customer&apos;s location by our courier partners.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-2xl font-semibold text-gray-900">
            2. Order Processing and Dispatch
          </h2>
          <p>
            Orders are processed after successful payment confirmation.
            Orders are generally dispatched within 3–6 working days
            after successful payment.
          </p>
          <p className="mt-3">
            In exceptional circumstances, dispatch may take up to
            7 working days. Processing may also take additional time
            during weekends, public holidays, promotional periods or
            unusually high order volumes.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-2xl font-semibold text-gray-900">
            3. Delivery Partners
          </h2>
          <p>
            Orders may be delivered through third-party courier and
            logistics partners selected by Ramani. The courier partner
            may vary depending on the delivery location and operational
            availability.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-2xl font-semibold text-gray-900">
            4. Delivery Time
          </h2>
          <p>
            Delivery time depends on the destination, courier partner,
            serviceability and other logistical factors. Delivery
            estimates are indicative and may change due to circumstances
            beyond Ramani&apos;s reasonable control.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-2xl font-semibold text-gray-900">
            5. Shipping Charges
          </h2>
          <p>
            A shipping charge of ₹100 applies to orders with a
            subtotal below ₹1,999.
          </p>
          <p className="mt-3">
            Orders with a subtotal of ₹1,999 or above are eligible
            for free shipping.
          </p>
          <p className="mt-3">
            The applicable shipping charge will be displayed during
            checkout before the order is placed.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-2xl font-semibold text-gray-900">
            6. Tracking Information
          </h2>
          <p>
            Where tracking information is available, Ramani will
            share the shipment details with the customer after the
            order has been dispatched.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-2xl font-semibold text-gray-900">
            7. Address Information
          </h2>
          <p>
            Customers are responsible for providing accurate and
            complete delivery information, including recipient name,
            phone number, address, city, state and PIN code.
          </p>
          <p className="mt-3">
            Incorrect or incomplete information may result in delivery
            delays or failed delivery attempts.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-2xl font-semibold text-gray-900">
            8. Delivery Delays
          </h2>
          <p>
            Delivery may be delayed due to weather conditions, natural
            events, transportation disruptions, courier operational
            issues, public holidays or other circumstances beyond
            Ramani&apos;s reasonable control.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-2xl font-semibold text-gray-900">
            9. Contact and Grievance Support
          </h2>
          <p>
            For shipping-related questions or complaints, customers
            may contact Ramani using the details below.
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
            Please include your order number when contacting us
            about an existing order.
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
