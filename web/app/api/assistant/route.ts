import { allow } from "@/lib/access";
import { answer } from "@/lib/assistant";
import { parseChatRequest, type ChatEvent } from "@/lib/chat";
import { gate, reply } from "@/lib/gate";
import { nepalNow } from "@/lib/market";

export const maxDuration = 300;

// A brake on a runaway page or a shared code. The hard limit on spending is the monthly
// limit set in the Claude Console (docs/ai-assistant.md).
const PER_DAY = 100;
const asked = new Map<string, number[]>();

/** One question, answered as a stream of JSON lines (ChatEvent). */
export async function POST(request: Request) {
  const refused = await gate(request);
  if (refused) return refused;
  const chat = parseChatRequest(await request.json().catch(() => null));
  if (!chat) return reply(400, { error: "That message could not be read." });
  if (!allow(asked, "minute", 8, 60_000) || !allow(asked, nepalNow().date, PER_DAY, 86_400_000)) {
    return reply(429, { error: "That is a lot of questions for now. Please try again a little later." });
  }

  const stop = new AbortController();
  request.signal.addEventListener("abort", () => stop.abort());
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: ChatEvent) => {
        if (!stop.signal.aborted) controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      };
      await answer(chat, send, stop.signal);
      if (!stop.signal.aborted) controller.close();
    },
    // He closed the page or pressed Stop: stop paying for the answer too.
    cancel() {
      stop.abort();
    },
  });
  return new Response(body, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" } });
}
