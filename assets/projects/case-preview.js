const preview = document.querySelector("[data-preview]");
const toolbar = preview?.querySelector(".case-devices");
const stage = preview?.querySelector("[data-stage]");
if (toolbar instanceof HTMLElement && stage instanceof HTMLElement) {
  const devices = [...toolbar.querySelectorAll("button[data-device]")];
  toolbar.hidden = false;
  toolbar.addEventListener("click", (event) => {
    const button =
      event.target instanceof Element
        ? event.target.closest("button[data-device]")
        : null;
    if (!(button instanceof HTMLButtonElement)) return;
    stage.dataset.device = button.dataset.device;
    for (const option of devices)
      option.setAttribute("aria-pressed", String(option === button));
  });
}

export {};
