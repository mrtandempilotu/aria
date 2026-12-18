// ElevenLabs metinden sese (TTS). Yalnızca sunucu tarafında kullanın.
// Belge: https://elevenlabs.io/docs/api-reference/text-to-speech/convert

const API_BASE = "https://api.elevenlabs.io";

/** Varsayılan: çok dilli model (Türkçe dahil). .env.local ile değiştirilebilir. */
export const DEFAULT_TTS_MODEL = "eleven_multilingual_v2";
/** Varsayılan ses: "Doğa - Upbeat and Rich" (Türkçe, erkek, İstanbul aksanı; kullanıcı seçti 2026-12-17).
 *  Başka ses için .env.local'da ELEVENLABS_VOICE_ID verin. */
export const DEFAULT_VOICE_ID = "IuRRIAcbQK5AQk1XevPj";

/** Anahtar tanımlı mı? Değilse video sessiz kalır, iş bozulmaz. */
export function ttsConfigured(): boolean {
  return Boolean(process.env.ELEVENLABS_API_KEY?.trim());
}

/** Metni MP3 (44.1 kHz, 128 kbps) olarak seslendirir. */
export async function synthesizeSpeech(text: string): Promise<Uint8Array> {
  const apiKey = process.env.ELEVENLABS_API_KEY?.trim();
  if (!apiKey) throw new Error("ELEVENLABS_API_KEY tanımlı değil.");
  const clean = text.trim();
  if (!clean) throw new Error("Seslendirilecek metin boş.");

  const voiceId = process.env.ELEVENLABS_VOICE_ID?.trim() || DEFAULT_VOICE_ID;
  const modelId = process.env.ELEVENLABS_MODEL_ID?.trim() || DEFAULT_TTS_MODEL;

  const res = await fetch(
    `${API_BASE}/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`,
    {
      method: "POST",
      headers: { "xi-api-key": apiKey, "Content-Type": "application/json", Accept: "audio/mpeg" },
      body: JSON.stringify({ text: clean, model_id: modelId }),
    },
  );
  if (!res.ok) {
    const detail = (await res.text().catch(() => "")).slice(0, 300);
    throw new Error(`ElevenLabs ${res.status}: ${detail}`);
  }
  return new Uint8Array(await res.arrayBuffer());
}

/** Seslendirmede bir kelimenin başlangıç ve bitiş anı (saniye). */
export type SpokenWord = { text: string; start: number; end: number };

type Alignment = {
  characters: string[];
  character_start_times_seconds: number[];
  character_end_times_seconds: number[];
};

/** Karakter zamanlarını kelimelere çevirir (boşluklardan böler). */
export function wordsFromAlignment(alignment: Alignment): SpokenWord[] {
  const words: SpokenWord[] = [];
  let current: SpokenWord | null = null;
  alignment.characters.forEach((ch, i) => {
    if (/\s/.test(ch)) {
      if (current) words.push(current);
      current = null;
      return;
    }
    const start = alignment.character_start_times_seconds[i] ?? 0;
    const end = alignment.character_end_times_seconds[i] ?? start;
    if (current) {
      current.text += ch;
      current.end = end;
    } else {
      current = { text: ch, start, end };
    }
  });
  if (current) words.push(current);
  return words;
}

/** Metni seslendirir ve kelime kelime zamanlamayı da döndürür (altyazı için). */
export async function synthesizeSpeechWithTimestamps(
  text: string,
): Promise<{ audio: Uint8Array; words: SpokenWord[] }> {
  const apiKey = process.env.ELEVENLABS_API_KEY?.trim();
  if (!apiKey) throw new Error("ELEVENLABS_API_KEY tanımlı değil.");
  const clean = text.trim();
  if (!clean) throw new Error("Seslendirilecek metin boş.");

  const voiceId = process.env.ELEVENLABS_VOICE_ID?.trim() || DEFAULT_VOICE_ID;
  const modelId = process.env.ELEVENLABS_MODEL_ID?.trim() || DEFAULT_TTS_MODEL;

  const res = await fetch(
    `${API_BASE}/v1/text-to-speech/${encodeURIComponent(voiceId)}/with-timestamps?output_format=mp3_44100_128`,
    {
      method: "POST",
      headers: { "xi-api-key": apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({ text: clean, model_id: modelId }),
    },
  );
  if (!res.ok) {
    const detail = (await res.text().catch(() => "")).slice(0, 300);
    throw new Error(`ElevenLabs ${res.status}: ${detail}`);
  }
  const body = (await res.json()) as { audio_base64: string; alignment?: Alignment | null };
  const audio = new Uint8Array(Buffer.from(body.audio_base64, "base64"));
  return { audio, words: body.alignment ? wordsFromAlignment(body.alignment) : [] };
}
