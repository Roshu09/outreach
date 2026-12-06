import { extractText, getDocumentProxy } from "unpdf";

// Text of a PDF, plus the hyperlinks behind words such as "Live demo"
export async function readPdfText(buffer) {
  const pdf = await getDocumentProxy(new Uint8Array(buffer));
  let text = (await extractText(pdf, { mergePages: false })).text.join("\n");
  const urls = new Set();
  for (let n = 1; n <= Math.min(pdf.numPages, 3); n++) {
    for (const a of await (await pdf.getPage(n)).getAnnotations()) if (/^https?:/i.test(a.url || "")) urls.add(a.url);
  }
  if (urls.size) text += `\n\nLinks in the CV:\n${[...urls].slice(0, 20).join("\n")}`;
  return text;
}
