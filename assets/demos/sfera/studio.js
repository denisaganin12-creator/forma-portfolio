const demo = document.querySelector(".demo-sfera");
const days = demo?.querySelector("[data-sf-days]");
const dialog = demo?.querySelector("[data-sf-dialog]");

if (days instanceof HTMLElement && dialog instanceof HTMLDialogElement) {
  const dayButtons = [...days.querySelectorAll("button[data-sf-day]")];
  const panels = [...demo.querySelectorAll("[data-sf-day-panel]")];
  const slots = [...demo.querySelectorAll("button[data-sf-slot]")];
  const status = demo.querySelector("[data-sf-status]");
  const title = dialog.querySelector("[data-sf-dialog-class]");
  const time = dialog.querySelector("[data-sf-dialog-time]");
  const clear = dialog.querySelector("[data-sf-clear]");
  const confirm = dialog.querySelector('button[value="confirm"]');
  let chosen = null;
  let activeSlot = null;

  function selectDay(day) {
    for (const button of dayButtons) {
      button.setAttribute("aria-pressed", String(button.getAttribute("data-sf-day") === day));
    }
    for (const panel of panels) {
      panel.toggleAttribute("hidden", panel.getAttribute("data-sf-day-panel") !== day);
    }
  }

  function detail(slot) {
    const name = slot.getAttribute("data-sf-class");
    const day = slot.getAttribute("data-sf-when");
    const hour = slot.getAttribute("data-sf-time");
    return { name, date: day + " в " + hour };
  }

  const calendar = demo.querySelector(".sf-calendar");
  function appointment(slot) {
    const [hours, minutes] = slot.dataset.sfTime.split(":").map(Number);
    const now = new Date();
    const start = new Date(now);
    const weekday = Number(slot.dataset.sfSlot.split("-")[0]) + 1;
    start.setDate(now.getDate() + (weekday - now.getDay() + 7) % 7);
    start.setHours(hours, minutes, 0, 0);
    if (start <= now) start.setDate(start.getDate() + 7);
    const end = new Date(+start + Number(slot.dataset.sfDuration)*60000);
    return {start, end};
  }
  const dayFormat = new Intl.DateTimeFormat("ru-RU", {month:"long", day:"numeric"});
  calendar.addEventListener("click", () => {
    if (!chosen) return;
    const {start, end} = appointment(chosen);
    const utc = d => d.toISOString().replace(/[-:]/g,"").replace(/\.\d+Z$/,"Z");
    const data = [
      "BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Sfera//Studio//RU","BEGIN:VEVENT",
      "UID:" + utc(start) + "@sfera.local","DTSTAMP:" + utc(new Date()),
      "DTSTART:" + utc(start), "DTEND:" + utc(end),
      "SUMMARY:SFERA — " + detail(chosen).name,
      "DESCRIPTION:Напоминание без бронирования.",
      "END:VEVENT","END:VCALENDAR",""
    ].join("\r\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([data], {type:"text/calendar;charset=utf-8"}));
    link.download = "Sfera-" + utc(start).slice(0,8) + ".ics";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  });

  function showSelection() {
    calendar.hidden = !chosen;
    for (const slot of slots) {
      const selected = chosen === slot;
      const { name, date } = detail(slot);
      const text = selected ? "Выбрано" : "Выбрать занятие";
      slot.setAttribute("aria-label", text + " " + name + " " + date);
      slot.toggleAttribute("data-sf-selected", selected);
      slot.firstChild.textContent = selected ? "Выбрано " : "Выбрать ";
    }
    if (chosen) {
      const { name, date } = detail(chosen);
      status.textContent = "Пробная запись: " + name + ", " + date + ", " + dayFormat.format(appointment(chosen).start) + ".";
    } else {
      status.textContent = "Пробная запись отменена.";
    }
  }

  for (const button of dayButtons) {
    button.addEventListener("click", () => selectDay(button.getAttribute("data-sf-day")));
  }
  for (const link of demo.querySelectorAll("[data-sf-jump]")) {
    link.addEventListener("click", () => selectDay(link.getAttribute("data-sf-jump")));
  }
  for (const slot of slots) {
    slot.removeAttribute("hidden");
    slot.addEventListener("click", () => {
      activeSlot = slot;
      const { name, date } = detail(slot);
      title.textContent = name;
      time.textContent = date + " · " + dayFormat.format(appointment(slot).start);
      clear.toggleAttribute("hidden", chosen !== slot);
      confirm.toggleAttribute("hidden", chosen === slot);
      dialog.returnValue = "";
      dialog.showModal();
    });
  }
  dialog.addEventListener("close", () => {
    if (dialog.returnValue === "confirm" || dialog.returnValue === "clear") {
      chosen = dialog.returnValue === "confirm" ? activeSlot : null;
      showSelection();
    }
    if (activeSlot instanceof HTMLElement) activeSlot.focus();
  });
  document.documentElement.classList.add("sf-interactive");
  const weekday = new Date().getDay();
  selectDay(String(weekday ? weekday-1 : 0));
  days.hidden = false;
}

const practice = document.getElementById("sf-practice");
const pace = document.querySelector(".sf-pace");
const flower = document.querySelector(".sf-flower");
const counter = flower.querySelector("span");
let timer = 0;

function finish(message) {
  clearInterval(timer);
  timer = 0;
  flower.removeAttribute("data-run");
  practice.textContent = "Начать практику";
  pace.textContent = message;
  counter.textContent = "30 с";
}
practice.addEventListener("click", () => {
  if (timer) return finish("");
  const start = performance.now();
  const update = () => {
    const elapsed = Math.floor((performance.now() - start)/1000);
    if (elapsed >= 30) return finish("Практика завершена");
    const next = elapsed % 10 < 4 ? "Вдох" : "Выдох";
    if (pace.textContent !== next) pace.textContent = next;
    counter.textContent = (30 - elapsed) + " с";
  };
  flower.setAttribute("data-run", "");
  practice.textContent = "Завершить практику";
  timer = setInterval(update, 200);
  update();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && timer) finish("");
});
