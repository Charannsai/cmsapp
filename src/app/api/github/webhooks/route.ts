import { NextResponse } from "next/server";
import { verifyWebhookSignature } from "@/lib/github/webhooks";

export async function POST(request: Request) {
  try {
    const payload = await request.text();
    const signature = request.headers.get("x-hub-signature-256");
    const event = request.headers.get("x-github-event");

    // Verify signature
    if (!signature || !verifyWebhookSignature(payload, signature)) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }

    const data = JSON.parse(payload);

    switch (event) {
      case "push":
        // Handle push events — check if content changed
        console.log(`Push to ${data.repository.full_name}: ${data.ref}`);
        // TODO: Check if pushed changes conflict with CMS content
        break;

      case "pull_request":
        // Handle PR events
        console.log(`PR on ${data.repository.full_name}: ${data.action}`);
        break;

      default:
        console.log(`Unhandled event: ${event}`);
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Webhook error:", error);
    return NextResponse.json(
      { error: "Webhook processing failed" },
      { status: 500 }
    );
  }
}
