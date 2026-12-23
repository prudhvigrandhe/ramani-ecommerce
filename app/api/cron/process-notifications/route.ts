
import { NextRequest, NextResponse } from "next/server";
import { processNotificationOutbox } from "@/lib/notifications/process-notification-outbox";

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get("authorization");

  if (
    !process.env.CRON_SECRET ||
    authHeader !== `Bearer ${process.env.CRON_SECRET}`
  ) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }

  try {
    const result = await processNotificationOutbox();

    return NextResponse.json({
      success: true,
      ...result,
    });
  } catch (error) {
    console.error("NOTIFICATION CRON ERROR:", error);

    return NextResponse.json(
      { error: "Notification processing failed." },
      { status: 500 }
    );
  }
}
