function load() {
  try {
    let id = localStorage.getItem("clientId");
    if (!id) localStorage.setItem("clientId", (id = crypto.randomUUID()));
    return id;
  } catch {
    return crypto.randomUUID();
  }
}

export const clientId = load();
