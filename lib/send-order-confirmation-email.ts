
import { Resend } from "resend";
import { supabaseAdmin } from "@/lib/supabase-admin";

const resend = new Resend(process.env.RESEND_API_KEY);

function escapeHtml(value: unknown) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[char];
  });
}

function formatPrice(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);
}

async function markEmailFailed(
  orderId: number,
  attempt: number,
  errorMessage: string
) {
  const { error } = await supabaseAdmin
    .from("orders")
    .update({
      confirmation_email_status: "failed",
      confirmation_email_error: errorMessage.slice(0, 1000),
    })
    .eq("id", orderId)
    .eq("confirmation_email_status", "sending")
    .eq("confirmation_email_attempts", attempt);

  if (error) {
    console.error("FAILED TO RECORD EMAIL FAILURE:", error);
  }
}

export async function sendOrderConfirmationEmail(orderId: number) {
  let emailClaimed = false;
  let claimedAttempt: number | null = null;

  try {
    if (!process.env.RESEND_API_KEY) {
      console.error("RESEND_API_KEY is missing.");
      return;
    }

    // Fetch order details.
    const { data: order, error: orderError } =
      await supabaseAdmin
        .from("orders")
        .select(`
          id,
          order_number,
          customer_name,
          email,
          phone,
          address_line1,
          address_line2,
          city,
          state,
          pincode,
          subtotal,
          shipping,
          tax,
          total,
          confirmation_email_sent_at
        `)
        .eq("id", orderId)
        .single();

    if (orderError || !order) {
      console.error("ORDER EMAIL FETCH ERROR:", orderError);
      return;
    }

    // Do not send again if already sent.
    if (order.confirmation_email_sent_at) {
      return;
    }

    if (!order.email) {
      console.error("Customer email is missing:", orderId);
      return;
    }

    // Fetch order items.
    const { data: items, error: itemsError } =
      await supabaseAdmin
        .from("order_items")
        .select(
          "product_name, product_image, price, quantity, size, subtotal"
        )
        .eq("order_id", orderId);

    if (itemsError || !items?.length) {
      console.error("ORDER ITEMS FETCH ERROR:", itemsError);
      return;
    }

    // Atomically claim the email before sending.
    const {
      data: claimedAttemptResult,
      error: claimError,
    } = await supabaseAdmin.rpc(
      "claim_order_confirmation_email",
      { p_order_id: orderId }
    );

    if (claimError) {
      console.error("EMAIL CLAIM ERROR:", claimError);
      return;
    }

    if (
      claimedAttemptResult === null ||
      claimedAttemptResult === undefined
    ) {
      console.log("Email already claimed or sent:", orderId);
      return;
    }

    claimedAttempt = Number(claimedAttemptResult);
    emailClaimed = true;

    const customerName = escapeHtml(order.customer_name);
    const orderNumber = escapeHtml(order.order_number);

    const address = [
      order.address_line1,
      order.address_line2,
      order.city,
      order.state,
      order.pincode,
    ]
      .filter(Boolean)
      .map(escapeHtml)
      .join(", ");

    const itemRows = items
      .map(
        (item) => `
          <tr>
            <td style="padding:12px;border-bottom:1px solid #eee;">
              ${escapeHtml(item.product_name)}
              <br />
              <span style="color:#777;font-size:13px;">
                Size: ${escapeHtml(item.size)}
                · Qty: ${item.quantity}
              </span>
            </td>
            <td style="padding:12px;border-bottom:1px solid #eee;text-align:right;">
              ${formatPrice(Number(item.subtotal))}
            </td>
          </tr>
        `
      )
      .join("");

    // Send confirmation email.
    const { data, error } = await resend.emails.send(
      {
        from: "Ramani Orders <orders@ramaniethnics.in>",
        to: [order.email],
        replyTo: "ramaniclothing04@gmail.com",
        subject: `Your Ramani order #${order.order_number} is confirmed!`,

        html: `
          <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#333;line-height:1.6;">
            <div style="background:#702963;padding:24px;text-align:center;">
              <h1 style="color:white;margin:0;">Ramani</h1>
            </div>

            <div style="padding:24px;">
              <h2 style="color:#702963;">Your order is confirmed!</h2>

              <p>Hi ${customerName},</p>

              <p>
                Thank you for shopping with Ramani.
                Your order <strong>#${orderNumber}</strong>
                has been successfully confirmed.
              </p>

              <h3>Order details</h3>

              <table style="width:100%;border-collapse:collapse;">
                ${itemRows}

                <tr>
                  <td style="padding:10px;">Subtotal</td>
                  <td style="padding:10px;text-align:right;">
                    ${formatPrice(Number(order.subtotal))}
                  </td>
                </tr>

                <tr>
                  <td style="padding:10px;">Shipping</td>
                  <td style="padding:10px;text-align:right;">
                    ${
                      Number(order.shipping) === 0
                        ? "FREE"
                        : formatPrice(Number(order.shipping))
                    }
                  </td>
                </tr>

                <tr>
                  <td style="padding:10px;">Tax</td>
                  <td style="padding:10px;text-align:right;">
                    ${formatPrice(Number(order.tax))}
                  </td>
                </tr>

                <tr>
                  <td style="padding:14px;font-weight:bold;border-top:1px solid #ddd;">
                    Total paid
                  </td>
                  <td style="padding:14px;text-align:right;font-weight:bold;border-top:1px solid #ddd;">
                    ${formatPrice(Number(order.total))}
                  </td>
                </tr>
              </table>

              <h3>Delivery address</h3>
              <p>${address}</p>

              <p>
                Your order is now being processed.
                Our delivery partner will contact you regarding shipment and delivery.
              </p>

              <p>
                Thank you for choosing Ramani!<br />
                <strong>Team Ramani</strong>
              </p>
            </div>

            <div style="background:#f7f7f7;padding:16px;text-align:center;color:#777;font-size:12px;">
              ramaniethnics.in
            </div>
          </div>
        `,
      },
      {
        idempotencyKey: `ramani-order-confirmation-${orderId}`,
      }
    );

    if (error || !data?.id) {
      console.error("RESEND EMAIL ERROR:", error);

      await markEmailFailed(
        orderId,
        claimedAttempt,
        error?.message ?? "Resend did not return an email ID"
      );

      emailClaimed = false;
      return;
    }

    // Record successful email sending.
    const { data: updatedOrder, error: updateError } =
      await supabaseAdmin
        .from("orders")
        .update({
          confirmation_email_sent_at: new Date().toISOString(),
          confirmation_email_status: "sent",
          confirmation_email_resend_id: data.id,
          confirmation_email_error: null,
        })
        .eq("id", orderId)
        .eq("confirmation_email_status", "sending")
        .eq("confirmation_email_attempts", claimedAttempt)
        .select("id")
        .maybeSingle();

    if (updateError || !updatedOrder) {
      console.error(
        "EMAIL SENT BUT DATABASE UPDATE FAILED:",
        updateError
      );
    } else {
      console.log("ORDER CONFIRMATION EMAIL SENT:", orderId, data.id);
    }

    emailClaimed = false;
  } catch (error) {
    console.error("ORDER CONFIRMATION EMAIL ERROR:", error);

    if (emailClaimed && claimedAttempt !== null) {
      const message =
        error instanceof Error
          ? error.message
          : "Unexpected email sending error";

      await markEmailFailed(orderId, claimedAttempt, message);
    }
  }
}
