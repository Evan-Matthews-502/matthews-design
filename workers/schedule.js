// Evan’s approval-only website discussion at tidycal.com/evan/meet.
const meetingId = 472180;
const day = 86400000;
const reply = (status, data = {}) => Response.json(data, {
  status, headers: { "Cache-Control": "no-store" },
});

async function api(token, path, body) {
  const result = await fetch("https://tidycal.com/api/booking-types" + path, {
    method: body ? "POST" : "GET",
    headers: { Authorization: "Bearer " + token, Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify(body), redirect: "manual", signal: AbortSignal.timeout(12000),
  });
  if (!result.ok) throw result.status;
  return (await result.json()).data;
}

function validDetails(body) {
  if (!body || typeof body.name !== "string" || !body.name.trim() || body.name.length > 191 ||
      typeof body.email !== "string" || body.email.length > 191 || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(body.email) ||
      typeof body.timezone !== "string" || !body.timezone || typeof body.start !== "string" ||
      !(Date.parse(body.start) > Date.now()) || !Array.isArray(body.answers) || body.answers.length > 50) return false;
  try { new Intl.DateTimeFormat("en", { timeZone: body.timezone }); } catch { return false; }
  return body.answers.every(a => Number.isSafeInteger(a?.id) && typeof a.value === "string" && a.value.length <= 4000);
}

export default async function schedule(request, env) {
  const url = new URL(request.url);
  const post = request.method === "POST";
  if (!post && request.method !== "GET") return reply(405);
  if (url.search) return reply(400);
  // Dashboard pastes can include line breaks. Never log the credential or provider response.
  const token = env.TIDYCAL_TOKEN?.replace(/\s/g, "");
  if (!token) return reply(503);
  if (post && request.headers.get("Origin") !== url.origin) return reply(403);
  if (post && request.headers.get("Content-Type")?.split(";")[0] !== "application/json") return reply(415);
  if (post && Number(request.headers.get("Content-Length") ?? Infinity) > 32000) return reply(413);

  let step = "rate_limit";
  try {
    const ip = request.headers.get("CF-Connecting-IP") || "local";
    const key = (post ? "booking:" : "slots:") + ip;
    if (!(await env.SUBMISSIONS.limit({ key })).success) return reply(429);
    const body = post ? await request.json().catch(() => null) : null;
    if (post && !validDetails(body)) return reply(422);

    step = "settings";
    const get = path => api(token, path);
    const path = "/" + meetingId;
    // Fail closed if the booking type changes or auto-confirmation is enabled.
    if (post) {
      const meeting = (await get("")).find(item => item.id === meetingId);
      if (meeting?.approval_required !== true || meeting.url_slug !== "meet" ||
          meeting.duration_minutes !== 30 || meeting.disabled_at || Number(meeting.price) !== 0) return reply(503);
    }
    step = "availability";
    const now = Date.now();
    const from = post ? Date.parse(body.start) : now;
    const range = new URLSearchParams({
      starts_at: new Date(from).toISOString(),
      ends_at: new Date(from + (post ? 1 : 60) * day).toISOString(),
    });
    const [slots, questions] = await Promise.all([get(path + "/timeslots?" + range), get(path + "/questions")]);
    const starts = slots.filter(s => s.available_bookings !== 0 && Date.parse(s.starts_at) > now)
      .map(s => new Date(s.starts_at).toISOString());
    if (!post) return reply(200, {
      starts,
      questions: questions.map(q => ({ id: q.id, label: q.question, required: !!q.required,
        type: q.question_type, options: q.question_answers?.filter(Boolean) || [] })),
    });

    // Recheck the offered slot, then let TidyCal arbitrate concurrent requests.
    const starts_at = new Date(from).toISOString();
    if (!starts.includes(starts_at)) return reply(409);
    const booking_questions = [];
    for (const q of questions) {
      const answer = body.answers.find(a => a.id === q.id)?.value.trim();
      if (!answer && q.required) return reply(422);
      if (answer && ["radio", "dropdown"].includes(q.question_type) && !q.question_answers.includes(answer)) return reply(422);
      if (answer) booking_questions.push({ booking_type_question_id: q.id, answer });
    }
    step = "request";
    const booking = await api(token, path + "/bookings", {
      starts_at, name: body.name.trim(), email: body.email, timezone: body.timezone, booking_questions,
    });
    return booking?.id && !booking.approved_at ? reply(201, { requested: true }) : reply(503);
  } catch (error) {
    if ([409, 422, 429].includes(error)) return reply(error);
    console.error({ event: "schedule_failed", step, reason: typeof error === "number" ? error : error?.name });
    return reply(503);
  }
}
