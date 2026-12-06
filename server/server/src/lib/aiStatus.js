// Remembers the last AI call so a fallback can be explained instead of silent
export const aiStatus = { ok: null, error: "", at: "" };

export const aiWorked = () => Object.assign(aiStatus, { ok: true, error: "", at: new Date().toISOString() });
export const aiFailed = (err) => Object.assign(aiStatus, { ok: false, error: String(err?.message || err).slice(0, 120), at: new Date().toISOString() });
