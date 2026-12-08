# Phase 0 source probe

- Run at: 2026-12-08 17:05:40 UTC = 2026-12-08 22:50 NPT (Tuesday)
- Ran from: AS8075 Microsoft Corporation in San Jose, US (IP 40.81.7.234)
- Trigger: schedule

Every value below was returned by the source during this run.

## nepalstock.com (NEPSE website API)

- TLS certificate verifies with a standard client: **yes** 
- Homepage reachable: **yes**, status 200, 1.07s, block signals: none
- robots.txt is a real rules file: NO
- API without a token: status 401 (<html><head><title>Error</title></head><body>WARNING: UNAUTHORIZED ACCESS</body></html>)
- Library used TLS verification: yes
- Requests sent: 28, HTTP statuses: {'200': 28}
- Burst of 10 quick calls: {'succeeded': 10, 'slowest_seconds': 0.27, 'errors': []}

| Call | OK | Seconds | Rows | Notes |
|---|---|---|---|---|
| market_status | yes | 1.88 |  | {"isOpen": "CLOSE", "asOf": "2026-12-08T15:00:00", "id": 80} |
| nepse_index | yes | 0.27 | 4 |  |
| sub_indices | yes | 0.27 | 13 |  |
| market_summary | yes | 0.27 | 6 |  |
| company_list | yes | 0.55 | 653 |  |
| security_list | yes | 0.54 | 574 |  |
| price_volume_today | yes | 0.29 | 279 |  |
| live_market | yes | 0.27 | 0 |  |
| top_gainers | yes | 0.28 | 180 |  |
| index_intraday_graph | yes | 0.55 | 609 |  |
| history_NABIL | yes | 0.82 |  | 2025-12-08 to 2026-12-07; paging {'totalElements': 229, 'totalPages': 1, 'size': 500, 'number': 0, 'last': True} |
| history_ACLBSL | yes | 0.28 |  | 2025-12-08 to 2026-12-07; paging {'totalElements': 229, 'totalPages': 1, 'size': 500, 'number': 0, 'last': True} |
| intraday_ticks_NABIL | yes | 0.27 | 115 |  |
| company_details_NABIL | yes | 0.28 |  | {"securityDailyTradeDto": {"securityId": "131", "openPrice": 523.0, "highPrice": 565.0, "lowPrice": 523.0, "totalTradeQuantity": 36278, "totalTrades": 282, "las ...[truncated] |
| floorsheet_first_page | yes | 0.3 |  | paging {'totalElements': 40341, 'totalPages': 2018} |

## Open history dataset (Aabishkar2/nepse-data on GitHub)

- Last commit: 2026-12-08T02:39:16Z
- NABIL: 3554 daily rows, 2011-05-15 to 2026-12-07; last row {'published_date': '2026-12-07', 'open': '565.0', 'high': '565.0', 'low': '547.0', 'close': '549.9', 'per_change': '0.16', 'traded_quantity': '59100.0', 'traded_amount': '32512794.8', 'status': '-1'}
- ACLBSL: 1408 daily rows, 2020-07-29 to 2026-12-07; last row {'published_date': '2026-12-07', 'open': '721.0', 'high': '735.0', 'low': '720.0', 'close': '734.0', 'per_change': '3.97', 'traded_quantity': '1764.0', 'traded_amount': '1280083.3', 'status': '1'}

## Public sites

| Site | Page | Reachable | Status | Seconds | Needed browser UA | Block signals | Detail |
|---|---|---|---|---|---|---|---|
| Sharesansar | robots.txt | yes | 200 | 0.28 | no | none | User-agent: * Disallow:  |
| Sharesansar | today-share-price | yes | 200 | 1.61 | no | none | 357 rows; Search Watch Video As of : 2026-12-08 S.No Symbol Conf. Open High Low Close LTP Close - LTP Close - LTP % VWA; ACLBSL ['1', 'ACLBSL', '41.72', '736.00', '744.00', '720.00', '730.00', '730.00', '0.00', '0.00', '731.97', '2,112.00'] |
| Merolagani | robots.txt | yes | 200 | 1.08 | no | none | real rules file: NO |
| Merolagani | LatestMarket.aspx | yes | 200 | 2.11 | no | none | 401 rows; Losers Live Trading As of 2026/12/08 15:00:00 Go to your Watchlist &rarr; Symbol LTP % Change Open High Low Qt |
| NepseAlpha | robots.txt | yes | 200 | 0.08 | no | none |  |
| NepseAlpha | homepage | yes | 200 | 1.23 | no | none |  |
| yonepse | /data/market_status.json | yes | 404 | 0.11 | no | none |  items; last-modified None |
| yonepse | /data/nepse_data.json | yes | 200 | 0.35 | no | none | 350 items; last-modified Tue, 10 Nov 2026 07:21:36 GMT |
| yonepse | /data/upcoming_ipo.json | yes | 404 | 0.26 | no | none |  items; last-modified None |

Full detail: `reports/phase0/latest.json`.
