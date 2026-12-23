import { z } from "zod";
import { answerSchema, configSchema, type Answers, type Config } from "../../config/schema";
import { defaultConfig } from "../../config/default";

const payloadSchema = z.object({
  version: z.literal(1),
  answers: z.record(z.string(), answerSchema),
  config: configSchema.optional(),
});
export type SharedData = { answers: Answers; config: Config };
const maxBytes = 2_000_000;
function encode(bytes: Uint8Array) {
  return btoa(Array.from(bytes, byte => String.fromCharCode(byte)).join("")).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}
export async function shareToken(answers: Answers, config: Config) {
  const payload = JSON.stringify({ version: 1, answers, config: JSON.stringify(config) === JSON.stringify(defaultConfig) ? undefined : config });
  if (new TextEncoder().encode(payload).length > maxBytes) throw new Error("Профиль слишком большой для ссылки.");
  const stream = new Blob([payload]).stream().pipeThrough(new CompressionStream("gzip"));
  return encode(new Uint8Array(await new Response(stream).arrayBuffer()));
}
export async function readToken(token: string): Promise<SharedData> {
  if (!token || token.length > maxBytes || !/^[A-Za-z0-9_-]+$/.test(token)) throw new Error("Некорректная ссылка.");
  const bytes = Uint8Array.from(atob(token.replaceAll("-", "+").replaceAll("_", "/")), c => c.charCodeAt(0));
  const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip")).getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > maxBytes) throw new Error("Профиль слишком большой.");
      chunks.push(value);
    }
  } finally { await reader.cancel(); }
  const raw = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { raw.set(chunk, offset); offset += chunk.length; }
  const data = payloadSchema.parse(JSON.parse(new TextDecoder().decode(raw)));
  return { answers: data.answers, config: data.config ?? defaultConfig };
}
