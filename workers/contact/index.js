const limits = { first: 100, last: 100, email: 254, phone: 64, subject: 200, message: 8000 };

function reply(status, error) {
  return Response.json(error ? { error } : { success: true }, {
    status, headers: { "Cache-Control": "no-store" },
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== "/api/contact") return new Response(null, { status: 404 });
    if (request.method !== "POST") return new Response(null, { status: 405, headers: { Allow: "POST" } });
    if (request.headers.get("Origin") !== url.origin) return reply(403, "Please submit from the contact page.");
    const mediaType = request.headers.get("Content-Type")?.split(";", 1)[0].trim().toLowerCase();
    if (mediaType !== "application/x-www-form-urlencoded")
      return reply(415, "Unsupported submission format.");

    const reader = request.body?.getReader();
    if (!reader) return reply(400, "Please complete the form.");
    const decoder = new TextDecoder();
    let encoded = "", bytes = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.length;
      if (bytes > 100000) {
        await reader.cancel();
        return reply(413, "Please shorten your message.");
      }
      encoded += decoder.decode(value, { stream: true });
    }

    const fields = new URLSearchParams(encoded + decoder.decode());
    const inquiry = {};
    for (const [key, max] of Object.entries(limits)) {
      const value = fields.get(key)?.trim();
      if (!value || value.length > max || (key !== "message" && /[\r\n]/.test(value)))
        return reply(422, `Please check the ${key} field.`);
      inquiry[key] = value;
    }
    if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(inquiry.email))
      return reply(422, "Please enter a valid email address.");
    if (!/\d/.test(inquiry.phone) || !/^[\d+().#*\s-]+$/.test(inquiry.phone))
      return reply(422, "Please check your phone number.");

    const id = crypto.randomUUID();
    try {
      const { success } = await env.SUBMISSIONS.limit({ key: request.headers.get("CF-Connecting-IP") || "local" });
      if (!success) return reply(429, "Please wait a minute before sending another message.");
      await env.INQUIRIES.put(id, JSON.stringify({ ...inquiry, received: new Date().toISOString() }),
        url.hostname === "staging.matthewsdesign.co" ? { expirationTtl: 86400 } : {});
    } catch {
      console.error(JSON.stringify({ event: "contact_submission_failed", inquiryId: id }));
      return reply(503, "We couldn’t confirm your submission. Please try again later.");
    }
    try {
      await env.EMAIL.send({
        from: env.CONTACT_FROM, to: "evan@matthewsdesign.co", replyTo: inquiry.email,
        subject: `${inquiry.subject} - Website Contact Inquiry`,
        text: `${inquiry.first} ${inquiry.last}\n${inquiry.email}\n${inquiry.phone}\n\n${inquiry.message}`,
      });
    } catch {
      console.error(JSON.stringify({ event: "contact_notification_failed", inquiryId: id }));
      // The inquiry is already saved. Keep the visitor from submitting it twice.
    }
    return request.headers.get("Accept")?.includes("application/json")
      ? reply(200)
      : Response.redirect(new URL("/thank-you/", url), 303);
  },
};
