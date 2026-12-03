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
  const day = form.querySelector("#sol-date");
  const guests = form.querySelector("#sol-guests");
  const times = form.querySelector("[data-sol-times]");
  const message = form.querySelector("[data-sol-unavailable]");
  const receipt = form.querySelector("[data-sol-receipt]");
  const submit = form.querySelector("button[type=submit]");
  const slots = ["12:00", "13:30", "15:00", "17:30", "19:00", "20:30"];

  if (
    day instanceof HTMLInputElement && guests instanceof HTMLSelectElement &&
    times instanceof HTMLElement && message instanceof HTMLElement &&
    receipt instanceof HTMLElement && submit instanceof HTMLButtonElement
  ) {
    const display = new Intl.DateTimeFormat("ru-RU", { weekday: "long", day: "numeric", month: "long" });
    const dateKey = (date) => [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, "0"),
      String(date.getDate()).padStart(2, "0"),
    ].join("-");
    function available(date) {
      if ([1, 2].includes(date.getDay())) return [];
      const now = new Date();
      return slots.filter(time =>
        dateKey(date) !== dateKey(now) ||
        new Date(dateKey(date) + "T" + time + ":00").getTime() > now.getTime(),
      );
    }
    function render() {
      const wasSelected = form.querySelector('input[name="time"]:checked')?.getAttribute("value");
      const date = new Date(day.value + "T12:00:00");
      const valid = day.checkValidity();
      const offered = valid ? available(date) : [];
      times.replaceChildren();
      for (const [index, time] of offered.entries()) {
        const label = document.createElement("label");
        label.className = "bistro-slot";
        const input = document.createElement("input");
        input.type = "radio";
        input.name = "time";
        input.value = time;
        input.checked = time === wasSelected || (!offered.includes(wasSelected) && index === 0);
        input.required = true;
        const text = document.createElement("span");
        text.textContent = time;
        label.append(input, text);
        times.append(label);
      }
      message.hidden = offered.length > 0;
      message.textContent = offered.length > 0 ? "" : valid ?
        "На этот день свободного времени нет. Выберите другую дату." :
        "Выберите дату в ближайшие две недели.";
      submit.disabled = offered.length === 0;
      receipt.hidden = true;
    }

    const now = new Date();
    day.min = dateKey(now);
    const latest = new Date(now);
    latest.setDate(latest.getDate() + 14);
    day.max = dateKey(latest);
    const first = new Date(now);
    while (!available(first).length) first.setDate(first.getDate() + 1);
    day.value = dateKey(first);
    day.addEventListener("change", render);
    form.addEventListener("change", () => { receipt.hidden = true; });
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const time = new FormData(form).get("time");
      const date = new Date(day.value + "T12:00:00");
      if (typeof time !== "string" || !day.checkValidity() || !available(date).includes(time)) {
        render();
        return;
      }
      const party = guests.selectedOptions[0].textContent;
      receipt.textContent = "Ваш выбор: " + display.format(date) + ", " + time + ", " + party +
        ". Это пример записи для сайта SÓL. Столик не забронирован.";
      receipt.hidden = false;
      receipt.focus();
    });
    render();
    form.hidden = false;
  }
}

