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

  function showSelection() {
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
      status.textContent = "Пробная запись: " + name + ", " + date + ".";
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
      time.textContent = date;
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
  selectDay("0");
  days.hidden = false;
}
