type Question = { id: number; label: string; type: string; required: boolean; options: string[] };
type Availability = { starts: string[]; questions: Question[] };

const el = (id: string) => document.getElementById(id)!;
const button = (id: string) => el(id) as HTMLButtonElement;
const picker = el("picker");
const form = el("details") as HTMLFormElement;
const zonePicker = button("timezone");
const detected = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
zonePicker.value = detected;
const menu = el("zone-menu");
const search = el("zone-search") as HTMLInputElement;
const options = el("zone-options");
const zones = new Set([detected, "UTC", ...Intl.supportedValuesOf("timeZone")]);
let activeOption = -1;

function highlight(index: number) {
  options.children[activeOption]?.classList.remove("active");
  activeOption = index;
  const item = options.children[index];
  if (!item) return search.removeAttribute("aria-activedescendant");
  item.classList.add("active");
  search.setAttribute("aria-activedescendant", item.id);
  item.scrollIntoView({ block: "nearest" });
}

const offsets = new Map<string, string>();
function updateOffsets() {
  // Use the same instant as the first time offered on the selected day.
  const instant = new Date(byDay.get(activeDay)?.[0] ?? Date.now());
  for (const timeZone of zones) {
    const parts = new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "longOffset" }).formatToParts(instant);
    const offset = parts.find(part => part.type === "timeZoneName")?.value.replace(/^GMT/, "");
    offsets.set(timeZone, offset || "+00:00");
  }
}

function filterZones() {
  const query = search.value.trim().toLowerCase().replaceAll("_", " ");
  const ids = [zonePicker.value, ...Array.from(zones).filter(id => id !== zonePicker.value)];
  const matches = ids.filter(id => id.replaceAll("_", " ").toLowerCase().includes(query) || offsets.get(id)?.includes(query));
  options.replaceChildren(...matches.map((id, index) => {
    const item = document.createElement("div");
    item.id = "zone-option-" + index;
    item.setAttribute("role", "option");
    item.setAttribute("aria-selected", String(id === zonePicker.value));
    const name = document.createElement("span");
    name.textContent = id.replaceAll("_", " ").replaceAll("/", " / ");
    const offset = document.createElement("span");
    offset.className = "zone-offset";
    offset.textContent = offsets.get(id)!;
    item.append(name, offset);
    item.onclick = () => {
      zonePicker.value = id;
      menu.hidePopover();
      changeZone();
      zonePicker.focus({ preventScroll: true });
    };
    return item;
  }));
  el("zone-empty").hidden = !!matches.length;
  options.scrollTop = 0;
  highlight(matches.length ? 0 : -1);
}

function placeMenu() {
  const trigger = zonePicker.getBoundingClientRect();
  const viewport = window.visualViewport;
  const top = viewport?.offsetTop ?? 0;
  const bottom = top + (viewport?.height ?? innerHeight);
  const above = trigger.top - top > bottom - trigger.bottom && bottom - trigger.bottom < 336;
  menu.style.setProperty("--room", Math.max(100, (above ? trigger.top - top : bottom - trigger.bottom) - 20) + "px");
  menu.style.left = Math.max(12, Math.min(innerWidth - menu.offsetWidth - 12,
    trigger.left + (trigger.width - menu.offsetWidth) / 2)) + "px";
  menu.style.top = above ? "auto" : trigger.bottom + 6 + "px";
  menu.style.bottom = above ? innerHeight - trigger.top + 6 + "px" : "auto";
}

menu.addEventListener("toggle", () => {
  const open = menu.matches(":popover-open");
  zonePicker.setAttribute("aria-expanded", String(open));
  if (open) {
    search.value = "";
    placeMenu();
    updateOffsets();
    filterZones();
    search.focus({ preventScroll: true });
    window.addEventListener("resize", placeMenu);
    window.addEventListener("scroll", placeMenu);
    window.visualViewport?.addEventListener("resize", placeMenu);
  } else {
    window.removeEventListener("resize", placeMenu);
    window.removeEventListener("scroll", placeMenu);
    window.visualViewport?.removeEventListener("resize", placeMenu);
  }
});
search.oninput = filterZones;
search.onkeydown = event => {
  if (event.key === "Tab") return menu.hidePopover();
  if (event.key === "Enter") {
    event.preventDefault();
    (options.children[activeOption] as HTMLElement | undefined)?.click();
  }
  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    const delta = event.key === "ArrowDown" ? 1 : -1;
    highlight(Math.min(options.childElementCount - 1, Math.max(0, activeOption + delta)));
  }
};

const dayLabel = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric" });
const monthLabel = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" });
function formatters(timeZone: string) {
  return {
    date: new Intl.DateTimeFormat("en-US", { timeZone, year: "numeric", month: "numeric", day: "numeric" }),
    time: new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", minute: "2-digit" }),
    zone: new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "short" }),
  };
}
let labels = formatters(detected);
let selected = "";
let activeDay = 0;
let month = new Date();
let loading: AbortController;
const byDay = new Map<number, string[]>();

// Keep UTC slot values intact. Only the calendar date and time labels change.
function groupSlots(starts: string[], preferred?: string) {
  labels = formatters(zonePicker.value);
  byDay.clear();
  for (const start of starts) {
    const parts = Object.fromEntries(labels.date.formatToParts(new Date(start)).map(p => [p.type, p.value]));
    const key = +new Date(+parts.year, +parts.month - 1, +parts.day);
    if (!byDay.has(key)) byDay.set(key, []);
    byDay.get(key)!.push(start);
    if (preferred === start) activeDay = key;
  }
}

function changeZone() {
  const starts = [...byDay.values()].flat();
  if (!starts.length) return;
  groupSlots(starts, byDay.get(activeDay)?.[0] ?? starts[0]);
  month = new Date(activeDay);
  calendar();
}

function zoneName(date: Date) {
  const city = zonePicker.value.split("/").at(-1)!.replaceAll("_", " ");
  const abbreviation = labels.zone.formatToParts(date).find(p => p.type === "timeZoneName")?.value;
  return city + (abbreviation && abbreviation !== city ? " (" + abbreviation + ")" : "");
}

function choice(label: string, action: (button: HTMLButtonElement) => void) {
  const item = document.createElement("button");
  item.textContent = label;
  item.onclick = () => action(item);
  return item;
}

const times = el("times");
function updateTimeFade() {
  const remaining = times.scrollHeight - times.clientHeight - times.scrollTop;
  times.parentElement!.classList.toggle("has-more", remaining > 1);
}
times.addEventListener("scroll", updateTimeFade, { passive: true });
new ResizeObserver(updateTimeFade).observe(times);

function showTimes() {
  el("date").textContent = activeDay ? dayLabel.format(activeDay) : "No times this month";
  const slots = byDay.get(activeDay) ?? [];
  el("zone").textContent = zoneName(new Date(slots[0] ?? Date.now()));
  zonePicker.setAttribute("aria-label", "Time zone, " + el("zone").textContent);
  times.replaceChildren(...slots.map(start =>
    choice(labels.time.format(new Date(start)), () => {
      selected = start;
      picker.hidden = true;
      form.hidden = false;
      el("problem").textContent = el("notice").textContent = "";
      el("summary").textContent = dayLabel.format(activeDay) + " at " + labels.time.format(new Date(start))
        + " · 30 min · " + zoneName(new Date(start));
      const stacked = matchMedia("(width < 64rem)").matches;
      el("summary").focus({ preventScroll: stacked });
      if (stacked) form.scrollIntoView({ block: "start" });
    })
  ));
  times.scrollTop = 0;
  updateTimeFade();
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
    groupSlots(data.starts.sort());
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
    const response = import.meta.env.DEV
      ? Response.json({ requested: true }, { status: 201 })
      : await fetch("/api/schedule", {
      method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(30000),
      body: JSON.stringify({ start: selected, timezone: zonePicker.value, name: fields.get("name"), email: fields.get("email"), answers }),
    });
    if (response.status === 409) {
      await load("That time is no longer available. Please choose another time.");
    } else if (response.status === 422) {
      el("problem").textContent = "Please check your email, phone number and answers.";
    } else if (response.status === 429) {
      el("problem").textContent = "Please wait a minute before trying again.";
    } else if (response.status === 201 && (await response.json()).requested === true) {
      window.location.replace("/success/");
      form.hidden = true;
      form.reset();
    } else throw Error();
  } catch {
    el("problem").textContent = "We couldn’t verify your request. Check your inbox before trying again or contact us below.";
  } finally {
    controls.forEach(control => control.disabled = false);
    confirm.textContent = import.meta.env.DEV ? "Preview request" : "Request meeting";
  }
};

load();
