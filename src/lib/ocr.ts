// Runs in the browser. The first use downloads the English language data (a few MB), then it is cached.
export async function readText(image: string, onProgress?: (fraction: number) => void) {
  if (!/^data:image\/(png|jpe?g|webp);base64,/.test(image)) throw new Error("Use a PNG, JPG or WebP photo.");
  const { createWorker } = await import("tesseract.js");
  const worker = await createWorker("eng", 1, { logger: m => { if (m.status === "recognizing text") onProgress?.(m.progress); } });
  try { return (await worker.recognize(image)).data.text; } finally { await worker.terminate(); }
}
