
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy | Ramani",
  description: "Learn how Ramani collects, uses, and protects your personal information.",
  alternates: {
    canonical: "/privacy",
  },
};

export default function PrivacyPolicyPage() {
  return (
    <main className="mx-auto max-w-4xl px-6 py-12">
      <h1 className="mb-3 text-3xl font-semibold text-[#5B214B]">
        Privacy Policy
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
            At Ramani, we respect your privacy and are committed to protecting
            the personal information you share with us when using our website
            and purchasing our products. This policy explains what information
            we collect, how we use it, and the choices available to you.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-semibold text-gray-900">
            2. Information We Collect
          </h2>
          <p className="mb-3">
            When you browse our website, place an order, or contact us, we may
            collect the following information:
          </p>
          <ul className="list-disc space-y-2 pl-6">
            <li>Your name and contact number.</li>
            <li>Your email address.</li>
            <li>Your shipping and billing address, including city, state, and pincode.</li>
            <li>Order details and purchase history.</li>
            <li>Payment status and relevant transaction references.</li>
            <li>Information you voluntarily provide when contacting customer support.</li>
          </ul>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-semibold text-gray-900">
            3. How We Use Your Information
          </h2>
          <p className="mb-3">
            We use the information collected for purposes such as:
          </p>
          <ul className="list-disc space-y-2 pl-6">
            <li>Processing and fulfilling your orders.</li>
            <li>Arranging shipping and delivery.</li>
            <li>Verifying payments and processing eligible refunds.</li>
            <li>Sending order confirmations and other order-related updates.</li>
            <li>Responding to questions, complaints, and customer support requests.</li>
            <li>Preventing fraudulent or unauthorised transactions.</li>
            <li>Meeting applicable legal and regulatory requirements.</li>
          </ul>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-semibold text-gray-900">
            4. Payments and Payment Information
          </h2>
          <p>
            Online payments on our website are processed through Razorpay.
            Payment information such as card details, CVV, and UPI PIN is
            handled by the payment service provider through its payment
            process. Ramani does not intend to collect or store your full card
            number, CVV, or UPI PIN. We may receive payment confirmation,
            transaction references, and payment status information required
            to manage your order.
          </p>
          <p className="mt-3">
            Your use of the payment service may also be subject to the payment
            provider&apos;s own terms and privacy policy.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-semibold text-gray-900">
            5. Third-Party Service Providers
          </h2>
          <p className="mb-3">
            We work with service providers to operate our website and fulfil
            your orders. These may include:
          </p>
          <ul className="list-disc space-y-2 pl-6">
            <li>
              <strong>Razorpay:</strong> To process online payments.
            </li>
            <li>
              <strong>Supabase:</strong> To support our website database and storage.
            </li>
            <li>
              <strong>Resend:</strong> To send order-related emails.
            </li>
            <li>
              <strong>Courier and logistics partners:</strong> To ship and deliver your orders.
            </li>
          </ul>
          <p className="mt-3">
            These providers may process relevant information to perform their
            services. Their handling of information may also be governed by
            their respective privacy policies and terms.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-semibold text-gray-900">
            6. Sharing of Information
          </h2>
          <p>
            We do not sell your personal information. We share information
            only when reasonably necessary to process payments, deliver
            orders, provide customer support, operate our website, comply
            with legal requirements, or protect the rights and safety of
            Ramani and our customers.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-semibold text-gray-900">
            7. Data Security
          </h2>
          <p>
            We take reasonable measures to protect the personal information
            we handle against unauthorised access, misuse, alteration, or
            disclosure. However, no website, storage system, or electronic
            transmission can be guaranteed to be completely secure.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-semibold text-gray-900">
            8. Data Retention
          </h2>
          <p>
            We retain personal information for as long as reasonably
            necessary to fulfil orders, provide customer support, maintain
            business and transaction records, resolve disputes, and meet
            applicable legal requirements. Information that is no longer
            required may be deleted or handled securely, subject to any
            applicable retention obligations.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-semibold text-gray-900">
            9. Your Privacy Requests
          </h2>
          <p>
            You may contact us to request access to, correction of, or
            deletion of your personal information, subject to applicable
            legal requirements and our need to retain certain business or
            transaction records. We may need to verify your identity before
            acting on a request.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-semibold text-gray-900">
            10. Children&apos;s Privacy
          </h2>
          <p>
            Our website is not intended to be directed at children under
            18 years of age. We do not knowingly seek to collect personal
            information from children. If you believe a child has provided
            us with personal information, please contact us so we can review
            the matter.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-semibold text-gray-900">
            11. Changes to This Policy
          </h2>
          <p>
            We may update this Privacy Policy from time to time. Any changes
            will be published on this page along with the revised update
            date. We encourage you to review this page periodically.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-semibold text-gray-900">
            12. Contact and Grievance Officer
          </h2>
          <p className="mb-3">
            If you have questions, concerns, or requests regarding this
            Privacy Policy or your personal information, you can contact us:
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
