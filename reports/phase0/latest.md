# Phase 0 source probe

- Run at: 2026-12-23 12:37:07 UTC = 2026-12-23 18:22 NPT (Wednesday)
- Ran from: AS8075 Microsoft Corporation in Dulles Town Center, US (IP 52.152.180.201)
- Trigger: schedule

Every value below was returned by the source during this run.

## nepalstock.com (NEPSE website API)

- TLS certificate verifies with a standard client: **yes** 
- Homepage reachable: **yes**, status 200, 1.47s, block signals: none
- robots.txt is a real rules file: NO
- API without a token: status 401 (<html><head><title>Error</title></head><body>WARNING: UNAUTHORIZED ACCESS</body></html>)
- Library used TLS verification: yes
- Requests sent: 2, HTTP statuses: {'200': 1}
- Burst of 10 quick calls: None

| Call | OK | Seconds | Rows | Notes |
|---|---|---|---|---|
| market_status | NO | 75.0 |  | CallTimeout: no answer within 75s |

## Open history dataset (Aabishkar2/nepse-data on GitHub)

- Last commit: 2026-12-22T19:41:39Z
- NABIL: 3564 daily rows, 2011-05-15 to 2026-12-22; last row {'published_date': '2026-12-22', 'open': '552.0', 'high': '553.0', 'low': '550.0', 'close': '551.5', 'per_change': '-0.09', 'traded_quantity': '27667.0', 'traded_amount': '15267352.1', 'status': '-1'}
- ACLBSL: 1418 daily rows, 2020-07-29 to 2026-12-22; last row {'published_date': '2026-12-22', 'open': '700.0', 'high': '710.0', 'low': '696.0', 'close': '710.0', 'per_change': '0.71', 'traded_quantity': '1115.0', 'traded_amount': '782108.0', 'status': '1'}

## Public sites

| Site | Page | Reachable | Status | Seconds | Needed browser UA | Block signals | Detail |
|---|---|---|---|---|---|---|---|
| Sharesansar | robots.txt | yes | 200 | 0.03 | no | none | User-agent: * Disallow:  |
| Sharesansar | today-share-price | yes | 200 | 1.4 | no | none | 359 rows; Search Watch Video As of : 2026-12-23 S.No Symbol Conf. Open High Low Close LTP Close - LTP Close - LTP % VWA; ACLBSL ['1', 'ACLBSL', '30.56', '711.00', '711.00', '700.00', '700.00', '700.00', '0.00', '0.00', '702.36', '1,233.00'] |
| Merolagani | robots.txt | yes | 200 | 0.98 | no | none | real rules file: NO |
| Merolagani | LatestMarket.aspx | yes | 200 | 4.97 | no | none | 403 rows; Losers Live Trading As of 2026/12/23 15:00:00 Go to your Watchlist &rarr; Symbol LTP % Change Open High Low Qt |
| NepseAlpha | robots.txt | yes | 200 | 0.05 | no | none |  |
| NepseAlpha | homepage | yes | 200 | 0.63 | no | none |  |
| yonepse | /data/market_status.json | yes | 404 | 0.07 | no | none |  items; last-modified None |
| yonepse | /data/nepse_data.json | yes | 200 | 0.04 | no | none | 380 items; last-modified Thu, 10 Dec 2026 02:58:30 GMT |
| yonepse | /data/upcoming_ipo.json | yes | 404 | 0.05 | no | none |  items; last-modified None |

Full detail: `reports/phase0/latest.json`.
