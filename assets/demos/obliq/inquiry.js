const form = document.querySelector("[data-obq-inquiry]");
if (form instanceof HTMLFormElement) {
  const description = form.querySelector("textarea[name=description]");
  const status = form.querySelector("[data-obq-status]");
  form.hidden = false;

  const error = form.querySelector("#obq-error");
  if (description instanceof HTMLTextAreaElement && error) {
    form.addEventListener("input", () => {
      if (status) status.textContent = "";
      if (description.value.trim()) {
        error.textContent = "";
        description.removeAttribute("aria-invalid");
      }
    });
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const fields = new FormData(form);
      const project = String(fields.get("description")).trim();
      if (!project) {
        error.textContent = "Добавьте пару слов о задаче. Например, где будет дом и кто в нём будет жить.";
        description.setAttribute("aria-invalid", "true");
        description.focus();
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


const guide = document.querySelector("[data-obq-guide]");
for (const slider of document.querySelectorAll(".obq-slider")) {
  const showSplit = () => {
    slider.parentElement.style.setProperty("--split", slider.value + "%");
    slider.setAttribute("aria-valuetext", slider.value + "% чертежа");
  };
  slider.hidden = false;
  if (guide) guide.hidden = false;
  slider.addEventListener("input", showSplit);
  showSplit();
}
