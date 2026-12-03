const form = document.querySelector("[data-obq-inquiry]");
if (form instanceof HTMLFormElement) {
  const description = form.querySelector("textarea[name=description]");
  const status = form.querySelector("[data-obq-status]");
  form.hidden = false;

  if (description instanceof HTMLTextAreaElement) {
    description.addEventListener("input", () => description.setCustomValidity(""));
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const fields = new FormData(form);
      const project = String(fields.get("description")).trim();
      if (!project) {
        description.setCustomValidity("Опишите ваш проект.");
        description.reportValidity();
        return;
      }

      const location = String(fields.get("location")).trim();
      const lines = [
        "OBLIQ · Бриф на проектирование",
        "",
        "Формат: " + fields.get("type"),
        location ? "Место: " + location : "",
        "",
        project,
      ];
      const url = URL.createObjectURL(
        new Blob([lines.join("\n") + "\n"], { type: "text/plain;charset=utf-8" }),
      );
      const link = document.createElement("a");
      link.href = url;
      link.download = "OBLIQ — бриф на проектирование.txt";
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      if (status) status.textContent = "Бриф готов. Проверьте папку загрузок.";
    });
  }
}

