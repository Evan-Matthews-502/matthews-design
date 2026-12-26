type Question = { id: number; label: string; type: string; required: boolean; options: string[] };
type Availability = { starts: string[]; questions: Question[] };

const el = (id: string) => document.getElementById(id)!;
const button = (id: string) => el(id) as HTMLButtonElement;
const compact = matchMedia("(width < 64rem)");
const expand = el("expand");
function showOverview(expanded: boolean) {
  expand.hidden = !compact.matches;
  expand.setAttribute("aria-expanded", String(expanded));
  expand.textContent = expanded ? "Show less" : "Show more";
  el("more-info").hidden = !expanded;
}
expand.onclick = () => showOverview(expand.getAttribute("aria-expanded") !== "true");
compact.onchange = () => showOverview(!compact.matches);
showOverview(!compact.matches);

const picker = el("picker");
const form = el("details") as HTMLFormElement;
const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
const zone = timezone.split("/").at(-1)!.replaceAll("_", " ");
const zoneLabel = new Intl.DateTimeFormat("en-US", { timeZoneName: "short" });
const dayLabel = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric" });
const timeLabel = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" });
const monthLabel = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" });
const dayKey = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
let selected = "";
let activeDay = 0;
let month = new Date();
let loading: AbortController;
const byDay = new Map<number, string[]>();

function choice(label: string, action: (button: HTMLButtonElement) => void) {
  const item = document.createElement("button");
  item.textContent = label;
  item.onclick = () => action(item);
  return item;
}

function showTimes() {
  el("date").textContent = activeDay ? dayLabel.format(activeDay) : "No times this month";
  const abbreviation = zoneLabel.formatToParts(activeDay || Date.now()).find(part => part.type === "timeZoneName")?.value;
  el("zone").textContent = "Times in " + zone + (abbreviation && abbreviation !== zone ? " (" + abbreviation + ")" : "");
  el("times").replaceChildren(...(byDay.get(activeDay) || []).map(start =>
    choice(timeLabel.format(new Date(start)), () => {
      selected = start;
      picker.hidden = true;
      form.hidden = false;
      el("problem").textContent = el("notice").textContent = "";
      el("summary").textContent = dayLabel.format(activeDay) + " at " + timeLabel.format(new Date(start))
        + " · 30 min · " + zone;
      el("summary").focus();
    })
  ));
}

function calendar(offset = 0) {
  const year = month.getFullYear();
  month = new Date(year, month.getMonth() + offset, 1);
  const next = new Date(month.getFullYear(), month.getMonth() + 1, 1);
  const days = [...byDay.keys()];
  if (!activeDay || offset) activeDay = days.find(d => d >= +month && d < +next) || 0;
  button("previous").disabled = !days.some(d => d < +month);
  button("next").disabled = !days.some(d => d >= +next);
  el("month").textContent = monthLabel.format(month);
  el("days").replaceChildren();
  for (const date = new Date(month); date < next; date.setDate(date.getDate() + 1)) {
    const value = +date;
    const day = choice(String(date.getDate()), item => {
      activeDay = value;
      el("days").querySelector('[aria-pressed="true"]')?.setAttribute("aria-pressed", "false");
      item.setAttribute("aria-pressed", "true");
      showTimes();
      if (matchMedia("(width < 48rem)").matches) el("date").focus();
    });
    day.setAttribute("aria-label", dayLabel.format(date));
    day.disabled = !byDay.has(value);
    if (!day.disabled) day.setAttribute("aria-pressed", String(activeDay === value));
    if (date.getDate() === 1) day.style.gridColumnStart = String(date.getDay() + 1);
    el("days").append(day);
  }
  showTimes();
}

function renderQuestions(questions: Question[]) {
  const previous = new FormData(form);
  el("questions").replaceChildren(...questions.map(q => {
    const label = document.createElement("label");
    label.textContent = q.label.replace(/:$/, "") + (q.required ? "" : " (optional)");
    const field = document.createElement(q.options.length ? "select" : q.type === "text" ? "textarea" : "input");
    if (field instanceof HTMLSelectElement) {
      field.add(new Option("Choose an option", ""));
      for (const option of q.options) field.add(new Option(option, option));
    } else {
      field.maxLength = 4000;
      if (field instanceof HTMLTextAreaElement) field.rows = 4;
      else if (q.type === "phone") {
        field.type = "tel";
        field.autocomplete = "tel";
      }
    }
    field.name = String(q.id);
    field.required = q.required;
    field.value = String(previous.get(field.name) ?? "");
    label.append(field);
    return label;
  }));
}

async function load(message = "") {
  loading?.abort();
  const controller = loading = new AbortController();
  picker.hidden = form.hidden = true;
  el("notice").setAttribute("aria-busy", "true");
  el("notice").textContent = "Checking availability…";
  try {
    const response = await fetch("/api/schedule", { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(16000)]) });
    if (response.status === 429) {
      el("notice").textContent = "Please wait a minute before checking availability again.";
      return;
    }
    if (!response.ok) throw Error();
    const data: Availability = await response.json();
    if (controller.signal.aborted) return;
    byDay.clear();
    for (const start of data.starts.sort()) {
      const key = dayKey(new Date(start));
      if (!byDay.has(key)) byDay.set(key, []);
      byDay.get(key)!.push(start);
    }
    if (!byDay.size) {
      el("notice").textContent = "There are no openings in the next 60 days.";
      return;
    }
    renderQuestions(data.questions);
    if (!byDay.has(activeDay)) activeDay = [...byDay.keys()][0];
    month = new Date(activeDay);
    calendar();
    picker.hidden = false;
    el("notice").textContent = message;
    if (message) el("date").focus();
  } catch {
    if (controller.signal.aborted) return;
    el("notice").replaceChildren("We couldn’t load the calendar. ", choice("Try again", () => load()));
  } finally {
    if (!controller.signal.aborted) el("notice").removeAttribute("aria-busy");
  }
}

button("previous").onclick = () => calendar(-1);
button("next").onclick = () => calendar(1);
button("back").onclick = () => {
  picker.hidden = false;
  form.hidden = true;
  el("date").focus();
};
form.onsubmit = async event => {
  event.preventDefault();
  const confirm = button("confirm");
  if (confirm.disabled) return;
  const fields = new FormData(form);
  const answers = [...fields].filter(([key]) => /^\d+$/.test(key)).map(([id, value]) => ({ id: Number(id), value }));
  const controls = [confirm, button("back")];
  controls.forEach(control => control.disabled = true);
  confirm.textContent = "Sending…";
  el("problem").textContent = "";
  try {
    const response = await fetch("/api/schedule", {
      method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(30000),
      body: JSON.stringify({ start: selected, timezone, name: fields.get("name"), email: fields.get("email"), answers }),
    });
    if (response.status === 409) {
      await load("That time is no longer available. Please choose another time.");
    } else if (response.status === 422) {
      el("problem").textContent = "Please check your email, phone number and answers.";
    } else if (response.status === 429) {
      el("problem").textContent = "Please wait a minute before trying again.";
    } else if (response.status === 201 && (await response.json()).requested) {
      form.hidden = true;
      el("success").hidden = false;
      el("help").hidden = true;
      el("when").textContent = el("summary").textContent;
      el("done").focus();
      form.reset();
    } else throw Error();
  } catch {
    el("problem").textContent = "We couldn’t verify your request. Check your inbox before trying again or contact us below.";
  } finally {
    controls.forEach(control => control.disabled = false);
    confirm.textContent = "Request meeting";
  }
};

load();
