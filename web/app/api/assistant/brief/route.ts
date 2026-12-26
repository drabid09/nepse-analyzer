import { dailyBrief } from "@/lib/assistant";
import { parseStocks } from "@/lib/chat";
import { DataError } from "@/lib/db";
import { gate, reply } from "@/lib/gate";

/** The daily brief for his starred companies. A POST, so the companies are not in the address or any log. */
export async function POST(request: Request) {
  const refused = await gate(request);
  if (refused) return refused;
  const body = await request.json().catch(() => null);
  try {
    return reply(200, { brief: await dailyBrief(parseStocks(body?.stocks)) });
  } catch (error) {
    console.error("brief failed:", error instanceof Error ? error.message : error);
    return reply(503, { error: error instanceof DataError ? error.message : "Today's brief is not available just now." });
  }
}
