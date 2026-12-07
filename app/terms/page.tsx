
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms & Conditions | Ramani",
  description: "Read the terms and conditions for using the Ramani website and placing orders.",
  alternates: {
    canonical: "/terms",
  },
};

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-4xl px-6 py-12">
      <h1 className="mb-3 text-3xl font-semibold text-[#5B214B]">
        Terms & Conditions
      </h1>

      <p className="mb-8 text-sm text-gray-500">
        Last updated: December 2026
      </p>

      <div className="space-y-8 text-gray-700 leading-7">
        <section>
          <h2 className="mb-3 text-xl font-semibold text-gray-900">
            1. Introduction
          </h2>
          <p>
            Welcome to Ramani. By accessing or using our website, you agree
            to these Terms & Conditions. Please read them carefully before
            browsing our website or placing an order. If you do not agree
            with these terms, please do not use our website.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-semibold text-gray-900">
            2. Products and Availability
          </h2>
          <p>
            Ramani offers women&apos;s clothing and fashion products. We make
            reasonable efforts to display product descriptions, images,
            colours, sizes, and other details accurately. However, actual
            colours may vary slightly depending on your screen, device, or
            display settings.
          </p>
          <p className="mt-3">
            All products are subject to availability. Product listings may
            be updated, changed, or discontinued without prior notice.
            If a product becomes unavailable after an order is placed, we
            will contact you regarding the order and any applicable refund.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-semibold text-gray-900">
            3. Pricing and Payments
          </h2>
          <p>
            All prices are displayed in Indian Rupees (INR). Applicable
            shipping charges, if any, will be shown during checkout before
            you complete your order.
          </p>
          <p className="mt-3">
            Online payments are processed through our payment service
            provider, Razorpay. Orders are processed subject to successful
            payment confirmation. You agree to provide accurate information
            and use a valid payment method when placing an order.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-semibold text-gray-900">
            4. Orders and Order Confirmation
          </h2>
          <p>
            Placing an order on our website is a request to purchase the
            selected products. Orders are subject to payment verification,
            product availability, and fulfilment checks. We may contact you
            if additional information is needed to process your order.
          </p>
          <p className="mt-3">
            An order may be cancelled by Ramani in exceptional circumstances,
            such as product unavailability or an issue that prevents
            fulfilment. If payment has already been received for an order
            that we cancel, the applicable amount will be refunded to the
            original payment method.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-semibold text-gray-900">
            5. Shipping and Delivery
          </h2>
          <p>
            Orders are dispatched within the timelines described in our
            Shipping Policy. Delivery timelines may vary depending on the
            destination, courier partner, and other circumstances beyond
            our control.
          </p>
          <p className="mt-3">
            Customers are responsible for providing a complete and accurate
            shipping address, contact number, and pincode.
          </p>
          <p className="mt-3">
            Please read our{" "}
            <a
              href="/shipping-policy"
              className="text-[#5B214B] underline"
            >
              Shipping Policy
            </a>{" "}
            for further details.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-semibold text-gray-900">
            6. Cancellation Policy
          </h2>
          <p>
            Customers may request cancellation before an order is shipped.
            Once an order has been shipped, cancellation may ordinarily
            not be possible, subject to applicable consumer rights.
          </p>
          <p className="mt-3">
            Approved prepaid cancellations will be refunded to the original
            payment method.
          </p>
          <p className="mt-3">
            Please read our{" "}
            <a
              href="/cancellation-policy"
              className="text-[#5B214B] underline"
            >
              Cancellation Policy
            </a>{" "}
            for the complete details.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-semibold text-gray-900">
            7. Returns and Refunds
          </h2>
          <p>
            Return and refund requests are handled according to our Return
            & Refund Policy. We do not accept returns or exchanges for
            change of mind, size or fit preferences, colour preferences,
            or styling preferences.
          </p>
          <p className="mt-3">
            Customers may report products that are damaged, defective, or
            incorrect within the reporting period specified in our policy.
            Such requests are subject to verification.
          </p>
          <p className="mt-3">
            Please read our{" "}
            <a
              href="/refund-policy"
              className="text-[#5B214B] underline"
            >
              Return & Refund Policy
            </a>{" "}
            for further details.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-semibold text-gray-900">
            8. Customer Responsibilities
          </h2>
          <p className="mb-3">
            When using our website, you agree to:
          </p>
          <ul className="list-disc space-y-2 pl-6">
            <li>Provide accurate and complete contact and delivery information.</li>
            <li>Use the website only for lawful purposes.</li>
            <li>Not attempt to interfere with the website or its security.</li>
            <li>Not misuse the website to commit fraud or place unauthorised orders.</li>
            <li>Not copy, distribute, or misuse website content without permission.</li>
          </ul>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-semibold text-gray-900">
            9. Intellectual Property
          </h2>
          <p>
            Website content, including text, images, graphics, logos, and
            design elements, belongs to Ramani or its respective owners
            and is protected by applicable intellectual property laws.
            You may not reproduce, distribute, or commercially use this
            content without prior permission.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-semibold text-gray-900">
            10. Limitation of Liability
          </h2>
          <p>
            Ramani makes reasonable efforts to keep the website accurate,
            secure, and available. However, temporary interruptions,
            technical issues, or errors may occur.
          </p>
          <p className="mt-3">
            Nothing in these Terms & Conditions is intended to exclude or
            restrict any rights or remedies that cannot legally be excluded
            or restricted under applicable law. Our responsibilities will
            be determined in accordance with applicable laws.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-semibold text-gray-900">
            11. Changes to These Terms
          </h2>
          <p>
            We may update these Terms & Conditions from time to time.
            Updated terms will be published on this page with a revised
            update date. Your continued use of the website after changes
            are published will be subject to the updated terms, to the
            extent permitted by applicable law.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-semibold text-gray-900">
            12. Contact and Grievance Officer
          </h2>
          <p className="mb-3">
            If you have questions or concerns about these Terms & Conditions,
            please contact us:
          </p>
          <div className="space-y-1">
            <p><strong>Business Name:</strong> Ramani</p>
            <p>
              <strong>Address:</strong> Kanaka Durga Colony, Nalgonda,
              508001, Telangana, India
            </p>
            <p><strong>Grievance Officer:</strong> Sowmya</p>
            <p>
              <strong>Email:</strong>{" "}
              <a
                href="mailto:ramaniclothing04@gmail.com"
                className="text-[#5B214B] underline"
              >
                ramaniclothing04@gmail.com
              </a>
            </p>
            <p><strong>Phone:</strong> +91 7330682554</p>
          </div>
        </section>
      </div>
    </main>
  );
}
