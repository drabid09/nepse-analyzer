# The AI assistant and the AI ranking

Built on 26 Dec 2026. Two parts that work together:

1. **The AI ranking**: a model trained on NEPSE history that orders about 270 companies every trading day by how they are expected to do over the next 21 trading days, compared with each other.
2. **The assistant**: a small pop-up on every page, only for Sanjeev. It opens with a daily brief and answers questions, using everything this site stores plus Nepali financial news.

It informs and suggests; it does not trade, and it does not say how much money to put where. It is not a licensed adviser. The decision is Sanjeev's.

## What the test showed

The model was tested year by year on 2017 to November 2026, each year with a model trained only on what was known before it. Costs are taken off: 0.75% for each buy and sell together, and 5% tax on gains.

| | AI ranking | The site's 0-100 score |
|---|---|---|
| Ranking skill (0 = guessing, 1 = perfect) | 0.084 | 0.023 |
| Could that be luck? (t; above 2 is unlikely luck) | 4.2 | 1.0 |
| Top 10, held while in the top fifth: a year, after costs | +17.5% | +10.0% |
| Its worst fall on the way | -42% | -55% |

The average share made +14.0% a year before costs, and the NEPSE Index +6.7%.

What followed over the next 21 trading days, by fifth of the ranking:

| | Bottom | 2nd | Middle | 4th | Top |
|---|---|---|---|---|---|
| Average result | +0.6% | +1.1% | +1.5% | +1.7% | +2.1% |
| Share that rose | 42% | 45% | 47% | 48% | 50% |

How to read it:

- **The ranking is real, and better than the score.** The order of the five groups is what a useful ranking looks like.
- **It is not a money machine.** The top 10's lead over the average share after costs (+0.3% a month) is too small to tell from luck (t 0.7). Two ways of trading it were tried, and the better one is shown here, which flatters it a little.
- **Among shares that trade more than Rs 50 lakh a day it showed no lead**: +8.0% a year after costs against +10.1% for the average such share.
- **Half of the top fifth still fell.** It says nothing about whether the whole market will rise.
- It mostly prefers steady, well-traded shares and marks down those that swing wildly, so it is most useful for what to look at first and what to stay away from.

News and company reports are not in the model: no dated archive of them exists to test on. The assistant reads current news when asked, and that part is judgement, not a tested signal.

The live record builds by itself: each ranking is scored 21 trading days later (`ai_rank_record`), and the assistant quotes it once it exists. That record, not the test, is what to trust in the end.

## How it works

| Part | Where |
|---|---|
| Model: features and ranking, plain numpy | `scripts/analytics/ai_model.py`, frozen model in `scripts/analytics/ai_model/model.json` |
| Training and the test above, run by hand | `scripts/analytics/ai_train.py` |
| Daily ranking, last step of the Analytics job (about 15:50) | `scripts/analytics/ai_rank.py` |
| Tables, scoring and access rules | `supabase/migrations/20261226000100_ai_ranking.sql` |
| Claude: its look-ups, instructions and answer stream | `web/lib/assistant.ts`, `web/app/api/assistant/` |
| The code and who may use it | `web/lib/access.ts`, `web/lib/gate.ts` |
| Daily brief | `web/lib/brief.ts` |
| The pop-up | `web/components/Assistant.tsx` |

- **The brief** is put together by fixed rules from stored data. It costs nothing and cannot misquote a number: the index, his starred companies and what changed for them, the top of the ranking, calls that changed, and any data problem.
- **The chat** runs on Claude Opus 5.6. It can look up the market, any company, filtered lists, price history and the track record, and search eight Nepali news and official sites. Every look-up is read-only. Merolagani and NepseAlpha are left out, as on the rest of the site.
- **If Claude declines a harmless question by mistake**, the request is answered by another Claude model automatically (the API's `fallbacks` setting).
- **Reminder**: a red dot on the button when a new brief is ready, and a calendar file (menu, "Add a daily reminder") that rings at 17:00 Monday to Friday with a link to the brief. It also rings on market holidays.

## Setting it up

The pop-up does not appear until all of this is done, and the rest of the site is unchanged until then.

1. **Database, before merging.** In Supabase, SQL Editor, run `supabase/migrations/20261226000100_ai_ranking.sql`. The weekly backup includes the new table and fails if it is missing.
2. **Claude key.** In the [Claude Console](https://platform.claude.com), add credit, set a monthly spend limit, and create an API key. The model needs the standard 30-day data retention.
3. **Vercel**, project, Settings, Environment Variables, for Production:
   - `ANTHROPIC_API_KEY`: the key. Never put it in a file or in chat.
   - `ASSISTANT_CODE`: a code of at least 10 characters, better four random words. This is what Sanjeev types once on each device.
4. **Redeploy** (Vercel, Deployments, Redeploy) and give Sanjeev the code in person or by phone.

To sign every device out, change `ASSISTANT_CODE` and redeploy. To switch the assistant off, remove either variable and redeploy.

## Cost

Only questions cost money. An estimate, not yet measured: $0.05 to $0.15 a question on Claude Opus 5.6 ($4 per million tokens in, $20 out), including up to three news searches at $0.01 each. Ten questions a day would be about $15 to $45 a month. Each answer writes its token count to Vercel's log, so the true figure can be read after a few days.

Limits: 8 questions a minute and 100 a day, 8 steps and 3 searches a question. These counts are kept in each server's memory, so they are a brake. **The hard limit is the monthly spend limit in the Claude Console.**

## Privacy and safety

- The site stays public to anyone with the address; the assistant needs the code. A device keeps a signed pass for 180 days, not the code. Five wrong tries lock the visitor out for ten minutes.
- The chat is kept only in his browser (the last 60 messages), and "Clear this chat" removes it. A question, the recent chat, the page he is on and his starred companies go to Anthropic to be answered. Questions are never written to this site's logs.
- News pages are treated as information, not instructions. The assistant has nothing it could misuse: no way to write data, send messages or trade. Links in answers go only to this site or to `https` addresses, and nothing in an answer runs as code.

## Tests

- `tests/test_ai_rank.py` and `tests/test_database.py`: the ranking, its scoring and the access rules, on a real Postgres in CI.
- `web/lib/*.test.ts`: the code and pass, the chat format, the brief.
- `web/e2e/assistant.mjs`: click-through against a stand-in for Claude (`web/e2e/mock-claude.mjs`), including refusals, spent credit, dropped connections, endless questions, hostile text and guessing the code.

**Not tested: real answers from Claude.** There was no key on the computer it was built on. After set-up, ask it a few questions you know the answer to before handing over the code.

## Retraining

Once or twice a year is enough. Needs `scikit-learn==1.6.1` and the local history file:

```bash
python scripts/analytics/ai_train.py local-data/nepse_20y.sqlite            # test only
python scripts/analytics/ai_train.py local-data/nepse_20y.sqlite --export   # also replace the model and web/lib/ai-test.json
```
