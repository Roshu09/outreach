import { clientId } from "./clientId.js";

export async function request(url, method = "GET", body) {
  const res = await fetch(url, {
    method,
    headers: { "x-client-id": clientId, "Content-Type": "application/json" },
    body: body && JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

export const STATUS = { draft: "Draft", test_sent: "Test sent", replied: "Replied", no_reply: "No reply" };
