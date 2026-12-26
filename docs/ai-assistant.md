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

News and company reports are not in the model: no dated archive of them exists to test on. The assistant is given current news with each question, and that part is judgement, not a tested signal.

The live record builds by itself: each ranking is scored 21 trading days later (`ai_rank_record`), and the assistant quotes it once it exists. That record, not the test, is what to trust in the end.

## How it works

| Part | Where |
|---|---|
| Model: features and ranking, plain numpy | `scripts/analytics/ai_model.py`, frozen model in `scripts/analytics/ai_model/model.json` |
| Training and the test above, run by hand | `scripts/analytics/ai_train.py` |
| Daily ranking, last step of the Analytics job (about 15:50) | `scripts/analytics/ai_rank.py` |
| Tables, scoring and access rules | `supabase/migrations/20261226000100_ai_ranking.sql`, `20261226000200_ai_rank_job.sql` |
| Look-ups, instructions and the request to the AI | `web/lib/assistant.ts`, `web/app/api/assistant/` |
| Which companies a question is about, reading the AI's stream, checking its figures | `web/lib/ask.ts` |
| News | `web/lib/news.ts` |
| The code and who may use it | `web/lib/access.ts`, `web/lib/gate.ts` |
| Daily brief | `web/lib/brief.ts` |
| The pop-up | `web/components/Assistant.tsx` |

- **The brief** is put together by fixed rules from stored data. It costs nothing and cannot misquote a number: the index, his starred companies and what changed for them, the top of the ranking, calls that changed, and any data problem.
- **The chat** runs on Google's Gemini, on its free service. The site itself looks up what a question needs (the market, the ranking, the companies named, his starred companies, a sector, history, the track record, news) and sends it with the question in **one request**. An AI that does its own looking up needs two to four requests a question, which would use up the free allowance after a few questions.
- **When one model's free allowance is used up, the next takes over**: `gemini-3.6-flash`, then `gemini-3.8-flash`, then the lighter `gemini-3.5-flash-lite`. The same happens when a model fails or says nothing for 8 seconds; the first one to speak is used and the others are stopped, so a slow answer can use up a request of two or three models. A model that failed or was overtaken is asked last for the next ten minutes, so the questions after it are not slowed down too. Free users feel Google's busy hours: on 26 Dec 2026 `gemini-3.8-flash` was overloaded all day and `gemini-3.6-flash` in the evening, and the lightest model answered.
- **It is told to think briefly** (`reasoning_effort: low`), because the looking up is already done. `AI_EFFORT` changes this; empty leaves the model's own setting.
- **When no AI is left, he still gets an answer**: the figures and headlines that were looked up, without the AI's words.
- **Figures are checked.** A price or percentage in an answer that is not in the data it was given is pointed out under the answer. This catches invented numbers, not a right number used wrongly.
- **News** comes from the free feeds of Onlinekhabar (English) and The Himalayan Times: headline, date and first sentences, with a link. Merolagani, NepseAlpha and papers that refuse AI use are left out.
- **Reminder**: a red dot on the button when a new brief is ready, and a calendar file (menu, "Add a daily reminder") that rings at 17:00 Monday to Friday with a link to the brief. It also rings on market holidays.

## Setting it up

The pop-up does not appear until all of this is done, and the rest of the site is unchanged until then.

1. **Database, before merging.** In Supabase, SQL Editor, run `supabase/migrations/20261226000100_ai_ranking.sql`, then `20261226000200_ai_rank_job.sql`. The weekly backup includes the new table and fails if it is missing; without the second file the Data health page cannot show the ranking's runs.
2. **Free AI key.** In [Google AI Studio](https://aistudio.google.com/apikey), sign in and create an API key. No card is needed; some accounts are asked to verify a phone number. **Do not turn on billing for that project**: without billing Google cannot charge anything.
3. **Vercel**, project, Settings, Environment Variables, for Production:
   - `AI_API_KEY`: the key. Never put it in a file or in chat.
   - `ASSISTANT_CODE`: a code of at least 10 characters, better four random words. This is what Sanjeev types once on each device.
4. **Redeploy** (Vercel, Deployments, Redeploy) and give Sanjeev the code in person or by phone.

To sign every device out, change `ASSISTANT_CODE` and redeploy. To switch the assistant off, remove either variable and redeploy.

## Free, and its limits

Everything here is free: the ranking runs in the existing GitHub job, the brief and the news on the existing Vercel plan, and the chat on Gemini's free service.

Google no longer publishes the free limits; it shows them for your own key at [AI Studio, rate limits](https://aistudio.google.com/rate-limit). Two independent sites read these there in October 2026:

| Model | Requests a day | Requests a minute |
|---|---|---|
| `gemini-3.6-flash` | 20 | 5 |
| `gemini-3.8-flash` | 20 | 5 |
| `gemini-3.5-flash-lite` | 500 | 15 |

So roughly 40 questions a day get the stronger models, and the rest the lighter one. The day starts again at midnight in California, 12:45 or 13:45 in Nepal. The site's own brake is 8 questions a minute and 100 a day.

Google can change or end the free service. Any service with an OpenAI-style chat address can take its place without a code change: set `AI_BASE_URL` and `AI_MODELS` (comma-separated, best first) next to `AI_API_KEY`.

## Privacy and safety

- The site stays public to anyone with the address; the assistant needs the code. A device keeps a signed pass for 180 days, not the code. Five wrong tries lock the visitor out for ten minutes.
- The chat is kept only in his browser (the last 60 messages), and "Clear this chat" removes it. Questions are never written to this site's logs.
- **The price of free:** on the free service Google may use what is sent to improve its products, and people at Google may read it ([terms](https://aistudio.google.com/docs/terms)). The pop-up says so. The site sends the question, the recent chat, the page he is on and public market data. It never sends his name, and his starred companies only when he asks about them.
- Google's terms say its answers are not to be relied on as financial advice, that users must be 18 or older, and that the free service may not be offered to users in the EEA, Switzerland or the UK. They also describe the service as meant for professional or business use.
- News is treated as information, not instructions. The AI has nothing it could misuse: it gets text and returns text, with no way to write data, send messages, open pages or trade. Links in answers go only to this site or to `https` addresses, and nothing in an answer runs as code.

## Tests

- `tests/test_ai_rank.py` and `tests/test_database.py`: the ranking, its scoring and the access rules, on a real Postgres in CI.
- `web/lib/*.test.ts`: the code and pass, the chat format, the brief.
- `web/e2e/assistant.mjs`: click-through against a stand-in for the AI and the news feeds (`web/e2e/mock-ai.mjs`), including used-up allowances, silent models, refusals, dropped connections, invented figures, hostile text and guessing the code.
- Tried by hand on 26 Dec 2026: the live news feeds, and finding companies by name in the live table (268 of 271; the other three need their symbol).

- Tried live on 26 Dec 2026 with real answers from Gemini: two banks compared, the week's news, what to buy, and a question in Nepali about next month's price. The prices, calls, scores, trends and price levels were checked against the company pages and the news figures against the papers' feeds, and all were right. What needed fixing: answers took 25 to 73 seconds, the lightest model answered the Nepali question in English and put the news date inside the source mark, which lost the link, right whole-number prices got a "check before relying on" note, and the reasons for shares to buy were general ones, because the reasons were not in what it was given.

After changing the model, the instructions or the data it gets, ask it a few questions you know the answer to.

## Retraining

Once or twice a year is enough. Needs `scikit-learn==1.6.1` and the local history file:

```bash
python scripts/analytics/ai_train.py local-data/nepse_20y.sqlite            # test only
python scripts/analytics/ai_train.py local-data/nepse_20y.sqlite --export   # also replace the model and web/lib/ai-test.json
```
