export const toast = (message, tone = "ok") =>
  window.dispatchEvent(new CustomEvent("toast", { detail: { message, tone } }));
