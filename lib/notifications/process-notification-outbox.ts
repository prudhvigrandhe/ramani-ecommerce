
import { Resend } from "resend";
import { supabaseAdmin } from "@/lib/supabase-admin";

const resend = new Resend(process.env.RESEND_API_KEY);

const FROM_EMAIL = "Ramani Orders <orders@ramaniethnics.in>";
const REPLY_TO = "ramaniclothing04@gmail.com";
const MY_ORDERS_URL = "https://www.ramaniethnics.in/orders";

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

export async function processNotificationOutbox() {
  if (!process.env.RESEND_API_KEY) {
    throw new Error("RESEND_API_KEY is missing.");
  }

  const { data: notifications, error } =
    await supabaseAdmin.rpc("claim_notification_outbox");

  if (error) {
    throw new Error(`Notification claim failed: ${error.message}`);
  }

  let sent = 0;
  let failed = 0;

  for (const notification of notifications ?? []) {
    try {
      if (notification.notification_type !== "order_cancelled") {
        throw new Error(
          `Unsupported notification type: ${notification.notification_type}`
        );
      }

      const { data: order, error: orderError } =
        await supabaseAdmin
          .from("orders")
          .select("order_number, customer_name")
          .eq("id", notification.order_id)
          .single();

      if (orderError || !order) {
        throw new Error("Could not load order details.");
      }

      const customerName = escapeHtml(order.customer_name);
      const orderNumber = escapeHtml(order.order_number);

      const { data: emailData, error: emailError } =
        await resend.emails.send(
          {
            from: FROM_EMAIL,
            to: [notification.recipient_email],
            replyTo: REPLY_TO,
            subject: `Your Ramani order #${order.order_number} has been cancelled`,
            html: `
              <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#333;line-height:1.6;">
                <div style="background:#702963;padding:24px;text-align:center;">
                  <h1 style="color:white;margin:0;">Ramani</h1>
                </div>

                <div style="padding:24px;">
                  <h2 style="color:#702963;">Your order has been cancelled</h2>

                  <p>Hi ${customerName},</p>

                  <p>
                    Your order <strong>#${orderNumber}</strong>
                    has been successfully cancelled.
                  </p>

                  <p>
                    For updates on your refund status, please visit
                    the <a href="${MY_ORDERS_URL}" style="color:#702963;">
                    My Orders</a> page on Ramani.
                  </p>

                  <p>
                    If you have any questions, please contact our support team.
                  </p>

                  <p>
                    Thank you,<br />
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
            idempotencyKey: `ramani-${notification.idempotency_key}`,
          }
        );

      if (emailError || !emailData?.id) {
        throw new Error(
          emailError?.message ?? "Resend did not return an email ID."
        );
      }

      const { error: updateError } = await supabaseAdmin
        .from("notification_outbox")
        .update({
          status: "sent",
          sent_at: new Date().toISOString(),
          resend_id: emailData.id,
          last_error: null,
        })
        .eq("id", notification.id)
        .eq("status", "sending")
        .eq("attempts", notification.attempts);

      if (updateError) {
        throw new Error(
          `Email sent but database update failed: ${updateError.message}`
        );
      }

      sent++;
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unknown notification error";

      const attempt = Number(notification.attempts);
      const retryDelaysMinutes = [5, 15, 60, 180];

      const nextAttempt =
        attempt < 5
          ? new Date(
              Date.now() +
                retryDelaysMinutes[attempt - 1] * 60 * 1000
            ).toISOString()
          : null;

      const { error: updateError } = await supabaseAdmin
        .from("notification_outbox")
        .update({
          status: "failed",
          last_error: message.slice(0, 1000),
          next_attempt_at: nextAttempt,
        })
        .eq("id", notification.id)
        .eq("status", "sending")
        .eq("attempts", attempt);

      if (updateError) {
        console.error("NOTIFICATION FAILURE UPDATE ERROR:", updateError);
      }

      console.error(
        "ORDER CANCELLATION EMAIL FAILED:",
        notification.order_id,
        message
      );

      failed++;
    }
  }

  return {
    processed: (notifications ?? []).length,
    sent,
    failed,
  };
}
