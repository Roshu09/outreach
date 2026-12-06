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

export const STATUS_STYLE = {
  draft: "bg-stone-100 text-stone-700",
  test_sent: "bg-yellow-100 text-yellow-900",
  replied: "bg-green-100 text-green-800",
  no_reply: "bg-stone-200 text-stone-600",
};

export const STATUS_DOT = {
  draft: "bg-stone-400",
  test_sent: "bg-yellow-400",
  replied: "bg-green-600",
  no_reply: "bg-stone-300",
};
