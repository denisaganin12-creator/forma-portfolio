const filters = document.querySelector(".bistro-filters");
if (filters instanceof HTMLElement) {
  const buttons = Array.from(filters.querySelectorAll("button[data-sol-filter]"));
  const courses = Array.from(document.querySelectorAll("[data-sol-course]"));
  filters.hidden = false;
  buttons.forEach(button => button.addEventListener("click", () => {
    const key = button.getAttribute("data-sol-filter");
    buttons.forEach(item => item.setAttribute("aria-pressed", String(item === button)));
    courses.forEach(course => course.toggleAttribute("hidden", key !== "all" && course.getAttribute("data-sol-course") !== key));
  }));
}

const form = document.querySelector("[data-sol-reserve]");
if (form instanceof HTMLFormElement) {
  const days = form.querySelector("[data-sol-days]");
  const monthLabel = form.querySelector("[data-sol-month]");
  const summary = form.querySelector("[data-sol-summary]");
  const times = form.querySelector("[data-sol-times]");
  const message = form.querySelector("[data-sol-unavailable]");
  const receipt = form.querySelector("[data-sol-receipt]");
  const submit = form.querySelector("button[type=submit]");
  const slots = ["12:00", "13:30", "15:00", "17:30", "19:00", "20:30"];

  if (
    days instanceof HTMLElement && times instanceof HTMLElement &&
    summary instanceof HTMLElement && monthLabel instanceof HTMLElement &&
    message instanceof HTMLElement && receipt instanceof HTMLElement &&
    submit instanceof HTMLButtonElement
  ) {
    const display = new Intl.DateTimeFormat("ru-RU", { weekday: "long", day: "numeric", month: "long" });
    const shortDay = new Intl.DateTimeFormat("ru-RU", { weekday: "short" });
    const shortMonth = new Intl.DateTimeFormat("ru-RU", { month: "short" });
    const dateKey = (date) => [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, "0"),
      String(date.getDate()).padStart(2, "0"),
    ].join("-");
    const offeredDays = new Map();

    function available(date) {
      if (!date || [1, 2].includes(date.getDay())) return [];
      const now = new Date();
      if (dateKey(date) < dateKey(now)) return [];
      return slots.filter(time =>
        dateKey(date) !== dateKey(now) ||
        new Date(dateKey(date) + "T" + time + ":00").getTime() > now.getTime(),
      );
    }

    function option(group, value, caption, checked) {
      const label = document.createElement("label");
      label.className = "bistro-option";
      const input = document.createElement("input");
      input.type = "radio";
      input.name = group;
      input.value = value;
      input.checked = checked;
      input.required = true;
      const text = document.createElement("span");
      text.textContent = caption;
      label.append(input, text);
      return { label, input, text };
    }

    function renderDates() {
      const selected = new FormData(form).get("date");
      offeredDays.clear();
      const now = new Date();
      // Two weeks of service, starting tomorrow after the last seating.
      for (let offset = 0; offset <= 14 && offeredDays.size < 10; offset++) {
        const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, 12);
        if (available(date).length) offeredDays.set(dateKey(date), date);
      }
      const active = offeredDays.has(selected) ? selected : offeredDays.keys().next().value;
      const range = Array.from(offeredDays.values());
      const first = range[0];
      const last = range[range.length - 1];
      const acrossMonths = first.getMonth() !== last.getMonth();
      const monthFormat = new Intl.DateTimeFormat("ru-RU", { month: "long" });
      monthLabel.textContent = acrossMonths
        ? monthFormat.format(first) + " — " + monthFormat.format(last)
        : monthFormat.format(first) + " " + first.getFullYear();
      days.replaceChildren();
      for (const [value, date] of offeredDays) {
        const { label, input, text } = option("date", value, "", value === active);
        input.setAttribute("aria-label", display.format(date));
        const weekday = document.createElement("small");
        weekday.textContent = shortDay.format(date);
        const number = document.createElement("strong");
        number.textContent = String(date.getDate());
        const month = document.createElement("small");
        month.textContent = shortMonth.format(date).replaceAll(".", "");
        text.append(weekday, number);
        if (acrossMonths) text.append(month);
        days.append(label);
      }
    }

    function renderTimes(previous) {
      const date = offeredDays.get(new FormData(form).get("date"));
      const offered = available(date);
      const selected = offered.includes(previous) ? previous : offered[0];
      times.replaceChildren();
      for (const time of slots) {
        const slot = option("time", time, time, time === selected);
        slot.input.disabled = !offered.includes(time);
        times.append(slot.label);
      }
      message.hidden = offered.length > 0;
      message.textContent = offered.length ? "" : "На этот день свободного времени нет. Выберите другую дату.";
      submit.disabled = offered.length === 0;
    }

    form.addEventListener("change", (event) => {
      receipt.hidden = true;
      message.hidden = true;
      if (event.target instanceof HTMLInputElement && event.target.name === "date") {
        renderTimes(new FormData(form).get("time"));
      }
    });
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const fields = new FormData(form);
      const date = offeredDays.get(fields.get("date"));
      const time = fields.get("time");
      if (!date || !available(date).includes(time)) {
        renderDates();
        renderTimes(time);
        message.textContent = "Это время уже прошло. Проверьте новую дату и время.";
        message.hidden = false;
        days.querySelector("input:checked")?.focus();
        return;
      }
      const party = form.querySelector('input[name="guests"]:checked').getAttribute("aria-label");
      receipt.hidden = false;
      summary.textContent = display.format(date) + " · " + time + " · " + party;
      receipt.scrollIntoView({ block: "nearest" });
    });
    renderDates();
    renderTimes(null);
    form.hidden = false;
  }
}
