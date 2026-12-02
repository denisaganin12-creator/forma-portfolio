function validContact(value) {
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return true;
  if (/^@[A-Za-z][A-Za-z0-9_]{3,31}$/.test(value)) return true;
  return (
    /^[+\d\s().-]+$/.test(value) && /^\d{7,15}$/.test(value.replace(/\D/g, ""))
  );
}

function downloadBrief(fields) {
  const content = [
    "Заявка на разработку сайта",
    "",
    `Имя: ${fields.name}`,
    `Контакт: ${fields.contact}`,
    `Тип проекта: ${fields.type}`,
    `Бюджет: ${fields.budget}`,
    "",
    fields.description,
  ].join("\n");
  const url = URL.createObjectURL(
    new Blob(["\uFEFF", content], { type: "text/plain;charset=utf-8" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = "Бриф на разработку сайта.txt";
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function fieldErrors(data) {
  return {
    name: !data.name
      ? "Укажите ваше имя."
      : data.name.length < 2
        ? "Укажите имя целиком."
        : data.name.length > 80
          ? "Сократите имя до 80 символов."
          : "",
    contact: !data.contact
      ? "Оставьте контакт для ответа."
      : data.contact.length > 160 || !validContact(data.contact)
        ? "Укажите почту, телефон или Telegram в формате @username."
        : "",
    type: !data.type ? "Выберите формат проекта или «Пока выбираю»." : "",
    description:
      !data.description || data.description.length < 10
        ? "Добавьте пару слов о задаче."
        : data.description.length > 4000
          ? "Сократите описание до 4000 символов."
          : "",
  };
}

/** @param {HTMLFormElement} form */
function setupForm(form) {
  const submit = /** @type {HTMLButtonElement} */ (
    form.querySelector('button[type="submit"]')
  );
  const text = form.querySelector("[data-submit-text]");
  const status = /** @type {HTMLElement} */ (
    form.querySelector(".brief-status")
  );
  const budgetValue = form.querySelector("[data-budget-value]");
  const controls =
    /** @type {NodeListOf<HTMLInputElement | HTMLTextAreaElement>} */ (
      form.querySelectorAll("input, textarea")
    );
  const configuration = form.querySelector("[data-brief-config]");
  const configurationText = form.querySelector("[data-brief-config-text]");
  const deadline = /** @type {HTMLInputElement} */ (
    form.elements.namedItem("deadline")
  );
  const description = /** @type {HTMLTextAreaElement} */ (
    form.elements.namedItem("description")
  );
  let attachedBrief = "";
  let attachedDeadline = "";
  const setAttachment = (value) => {
    attachedBrief = value;
    if (configuration) configuration.toggleAttribute("hidden", !value);
    if (configurationText) configurationText.textContent = value;
    description.required = !value;
    description.minLength = value ? 0 : 10;
  };
  form.addEventListener("portfolio:attach-configuration", (event) => {
    if (!(event instanceof CustomEvent) || !configuration) return;
    const { type, deadline: timing, summary } = event.detail;
    setAttachment(String(summary).slice(0, 1200));
    if (deadline && (!deadline.value || deadline.value === attachedDeadline)) {
      attachedDeadline = String(timing || "").slice(0, 120);
      deadline.value = attachedDeadline;
    }
    for (const radio of form.querySelectorAll('input[name="type"]')) {
      if (radio instanceof HTMLInputElement && radio.value === type) {
        radio.checked = true;
        radio.dispatchEvent(new Event("input", { bubbles: true }));
        break;
      }
    }
    if (!form.querySelector("#brief-error-description")?.hasAttribute("hidden"))
      showFieldError("description", "");
    status.textContent = "Параметры добавлены к заявке.";
    delete status.dataset.kind;
  });
  form
    .querySelector("[data-brief-config-remove]")
    ?.addEventListener("click", () => {
      setAttachment("");
      if (deadline?.value === attachedDeadline) deadline.value = "";
      attachedDeadline = "";
      description.focus();
      status.textContent = "Параметры убраны из заявки.";
    });
  const online = form.dataset.contactMode === "server";
  let submissionId;
  let lastPayload;
  const idleLabel = online ? "Отправить заявку" : "Сохранить бриф";
  text.textContent = idleLabel;
  form.noValidate = true;

  const readFields = () =>
    Object.fromEntries(
      Array.from(new FormData(form), ([key, value]) => [
        key,
        String(value).trim(),
      ]),
    );
  const displayBudget = () => {
    budgetValue.textContent =
      form
        .querySelector('input[name="budget"]:checked')
        ?.getAttribute("value") || "";
  };
  displayBudget();
  function collectedFields() {
    const data = readFields();
    const notes = data.description;
    const timing = data.deadline;
    delete data.deadline;
    const supplemental = [
      timing ? "Желаемый срок: " + timing : "",
      attachedBrief ? "Параметры проекта:\n" + attachedBrief : "",
    ].filter(Boolean);
    data.description = [notes, ...supplemental].filter(Boolean).join("\n\n");
    return { data, notes };
  }
  function validation({ data, notes }) {
    const issues = fieldErrors(data);
    if (!attachedBrief && notes.length < 10)
      issues.description = "Добавьте пару слов о задаче.";
    if (data.description.length > 4000)
      issues.description =
        "Сократите текст. Общий лимит с параметрами — 4000 символов.";
    return issues;
  }

  function showFieldError(name, message) {
    const error = /** @type {HTMLElement} */ (
      form.querySelector("#brief-error-" + name)
    );
    const field = /** @type {HTMLInputElement | HTMLTextAreaElement} */ (
      form.querySelector('[name="' + name + '"]')
    );
    error.textContent = message;
    error.hidden = !message;
    field.setCustomValidity(message);
    if (message) {
      field.setAttribute("aria-invalid", "true");
      field.setAttribute("aria-describedby", error.id);
    } else {
      field.removeAttribute("aria-invalid");
      field.removeAttribute("aria-describedby");
    }
    return field;
  }

  form.addEventListener("input", (event) => {
    const field = event.target;
    if (
      !(
        field instanceof HTMLInputElement ||
        field instanceof HTMLTextAreaElement
      )
    )
      return;
    if (field.name === "budget") displayBudget();
    const error = form.querySelector("#brief-error-" + field.name);
    if (error instanceof HTMLElement && !error.hidden)
      showFieldError(field.name, validation(collectedFields())[field.name]);
    status.textContent = "";
    delete status.dataset.kind;
  });
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (submit.disabled) return;
    const collected = collectedFields();
    const { data } = collected;
    let firstInvalidField;
    for (const [name, message] of Object.entries(validation(collected))) {
      const field = showFieldError(name, message);
      if (message && !firstInvalidField) firstInvalidField = field;
    }
    if (firstInvalidField) {
      status.textContent = "Проверьте выделенные поля.";
      status.dataset.kind = "error";
      firstInvalidField.focus();
      return;
    }
    if (!online) {
      downloadBrief(data);
      status.textContent =
        "Бриф подготовлен для скачивания. Отправьте его выбранному исполнителю.";
      return;
    }
    const payload = JSON.stringify(data);
    if (lastPayload !== payload) {
      submissionId = Array.from(
        crypto.getRandomValues(new Uint8Array(16)),
        (n) => n.toString(16).padStart(2, "0"),
      ).join("");
      lastPayload = payload;
    }
    submit.disabled = true;
    controls.forEach((field) => {
      field.disabled = true;
    });
    form.setAttribute("aria-busy", "true");
    text.textContent = "Отправляю…";
    status.textContent = "Отправляем заявку.";
    delete status.dataset.kind;
    try {
      const response = await fetch(form.action, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, id: submissionId }),
        signal: AbortSignal.timeout(15000),
      });
      const result = await response.json();
      if (!response.ok || result?.saved !== true)
        throw new Error(
          result?.error || "Сервер не подтвердил сохранение заявки.",
        );
      form.reset();
      setAttachment("");
      attachedDeadline = "";
      lastPayload = undefined;
      status.textContent = "Спасибо, заявка получена.";
      status.dataset.kind = "success";
    } catch (error) {
      status.textContent =
        error instanceof TypeError || error.name === "TimeoutError"
          ? "Связь прервалась. Проверьте подключение и повторите отправку."
          : error.message;
      status.dataset.kind = "error";
    } finally {
      controls.forEach((field) => {
        field.disabled = false;
      });
      displayBudget();
      submit.disabled = false;
      form.removeAttribute("aria-busy");
      text.textContent = idleLabel;
    }
  });
}

for (const form of document.querySelectorAll("form[data-contact-mode]"))
  if (form instanceof HTMLFormElement) setupForm(form);
