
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

export async function sendOrderConfirmationEmail(orderId: number) {
  try {
    if (!process.env.RESEND_API_KEY) {
      console.error("RESEND_API_KEY is missing.");
      return;
    }

    const { data: order, error: orderError } =
      await supabaseAdmin
        .from("orders")
        .select(
          `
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
          `
        )
        .eq("id", orderId)
        .single();

    if (orderError || !order) {
      console.error("ORDER EMAIL FETCH ERROR:", orderError);
      return;
    }

    // Do not send the same confirmation again.
    if (order.confirmation_email_sent_at) {
      return;
    }

    if (!order.email) {
      console.error("Customer email is missing for order:", orderId);
      return;
    }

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

    const { data, error } = await resend.emails.send({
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
    });

    if (error || !data?.id) {
      console.error("RESEND EMAIL ERROR:", error);
      return;
    }

    // Record successful acceptance by Resend.
    const { error: updateError } = await supabaseAdmin
      .from("orders")
      .update({
        confirmation_email_sent_at: new Date().toISOString(),
      })
      .eq("id", orderId)
      .is("confirmation_email_sent_at", null);

    if (updateError) {
      console.error("EMAIL SENT BUT DATABASE UPDATE FAILED:", updateError);
    }
  } catch (error) {
    // Email failure must never affect the completed order.
    console.error("ORDER CONFIRMATION EMAIL ERROR:", error);
  }
}
