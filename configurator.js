const form = document.querySelector("[data-configurator]");

if (form instanceof HTMLFormElement) {
  const sections = [...form.querySelectorAll("[data-config-step]")];
  const navigation = [...form.querySelectorAll("[data-config-go]")];
  const summary = form.querySelector("[data-config-summary]");
  const dateField = /** @type {HTMLInputElement} */ (
    form.elements.namedItem("date")
  );
  const dateLabel = form.querySelector("[data-config-date]");
  const dateWarning = form.querySelector("[data-config-date-error]");
  const status = form.querySelector("[data-config-status]");
  const next = form.querySelector("[data-config-next]");
  const back = form.querySelector("[data-config-back]");
  let step = 0;
  let reached = 0;

  const read = (data, name) => String(data.get(name) || "").trim();
  const list = (data, name) => data.getAll(name).map(String).join(", ");
  function details() {
    const data = new FormData(/** @type {HTMLFormElement} */ (form));
    const targetDate = read(data, "date");
    const timing = read(data, "deadline");
    const dateRequired = timing === "К определённой дате";
    const deadline =
      dateRequired && targetDate
        ? new Intl.DateTimeFormat("ru-RU", {
            dateStyle: "long",
            timeZone: "UTC",
          }).format(new Date(targetDate + "T12:00:00Z"))
        : timing;
    return {
      data,
      deadline,
      dateRequired,
      rows: [
        ["Тип сайта", read(data, "type")],
        ["Объём", read(data, "pages")],
        ["Дизайн", read(data, "design")],
        ["Анимация", read(data, "motion")],
        [
          "Функции",
          list(data, "features") || "Пока без дополнительных функций",
        ],
        ["Интеграции", list(data, "integrations") || "Уточним при обсуждении"],
        ["Дополнительно", read(data, "custom")],
      ].filter(([, value]) => value),
    };
  }

  function updateSummary() {
    const { rows, deadline, dateRequired } = details();
    dateLabel.toggleAttribute("hidden", !dateRequired);
    if (!dateRequired || dateField.value) {
      dateField.removeAttribute("aria-invalid");
      dateWarning.textContent = "";
    }
    const items = [];
    for (const [label, value] of [...rows, ["Срок", deadline]]) {
      const term = document.createElement("dt");
      const entry = document.createElement("dd");
      term.textContent = label;
      entry.textContent = value;
      items.push(term, entry);
    }
    summary.replaceChildren(...items);
  }

  function moveTo(index) {
    step = index;
    reached = Math.max(reached, index);
    for (const [position, section] of sections.entries())
      section.toggleAttribute("hidden", position !== step);
    for (const [position, button] of navigation.entries()) {
      button.toggleAttribute("disabled", position > reached);
      if (position === step) button.setAttribute("aria-current", "step");
      else button.removeAttribute("aria-current");
    }
    next.textContent =
      step === sections.length - 1 ? "Перенести в заявку" : "Продолжить";
    back.toggleAttribute("hidden", step === 0);
    status.textContent = "";
    sections[step].querySelector("h3").focus({ preventScroll: true });
    sections[step]
      .querySelector("h3")
      .scrollIntoView({ block: "nearest", behavior: "instant" });
    updateSummary();
  }

  form.addEventListener("input", updateSummary);
  for (const [index, button] of navigation.entries())
    button.addEventListener("click", () => moveTo(index));
  back.addEventListener("click", () => moveTo(step - 1));

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (step < sections.length - 1) {
      moveTo(step + 1);
      return;
    }
    const { data, deadline, dateRequired, rows } = details();
    if (dateRequired && !dateField.value) {
      dateField.setAttribute("aria-invalid", "true");
      dateWarning.textContent = "Укажите желаемую дату запуска.";
      dateField.focus();
      return;
    }
    const target = document.querySelector(".brief-form");
    if (
      !(target instanceof HTMLFormElement) ||
      target.hasAttribute("aria-busy")
    ) {
      status.textContent =
        "Дождитесь отправки текущей заявки и попробуйте ещё раз.";
      return;
    }
    const payload = {
      type: read(data, "type"),
      deadline,
      summary: rows.map(([label, value]) => label + ": " + value).join("\n"),
    };
    target.dispatchEvent(
      new CustomEvent("portfolio:attach-configuration", { detail: payload }),
    );
    if (location.hash !== "#contact") history.pushState(null, "", "#contact");
    const name = target.querySelector('input[name="name"]');
    if (name instanceof HTMLElement) name.focus();
  });
  form.hidden = false;
}
