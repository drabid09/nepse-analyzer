# Phase 0 source probe

- Run at: 2026-12-04 06:16:12 UTC = 2026-12-04 12:01 NPT (Friday)
- Ran from: AS8075 Microsoft Corporation in San Jose, US (IP 52.157.3.65)
- Trigger: schedule

Every value below was returned by the source during this run.

## nepalstock.com (NEPSE website API)

- TLS certificate verifies with a standard client: **yes** 
- Homepage reachable: **yes**, status 200, 1.65s, block signals: none
- robots.txt is a real rules file: NO
- API without a token: status 401 (<html><head><title>Error</title></head><body>WARNING: UNAUTHORIZED ACCESS</body></html>)
- Library used TLS verification: yes
- Requests sent: 28, HTTP statuses: {'200': 28}
- Burst of 10 quick calls: {'succeeded': 10, 'slowest_seconds': 0.27, 'errors': []}

| Call | OK | Seconds | Rows | Notes |
|---|---|---|---|---|
| market_status | yes | 1.94 |  | {"isOpen": "OPEN", "asOf": "2026-12-04T11:59:57.694409", "id": 80} |
| nepse_index | yes | 0.27 | 4 |  |
| sub_indices | yes | 0.27 | 13 |  |
| market_summary | yes | 0.27 | 4 |  |
| company_list | yes | 0.55 | 653 |  |
| security_list | yes | 0.54 | 574 |  |
| price_volume_today | yes | 0.29 | 260 |  |
| live_market | yes | 0.54 | 296 |  |
| top_gainers | yes | 0.28 | 113 |  |
| index_intraday_graph | yes | 0.55 | 131 |  |
| history_NABIL | yes | 0.81 |  | 2025-12-07 to 2026-12-03; paging {'totalElements': 228, 'totalPages': 1, 'size': 500, 'number': 0, 'last': True} |
| history_ACLBSL | yes | 0.28 |  | 2025-12-07 to 2026-12-03; paging {'totalElements': 228, 'totalPages': 1, 'size': 500, 'number': 0, 'last': True} |
| intraday_ticks_NABIL | yes | 0.28 | 21 |  |
| company_details_NABIL | yes | 0.29 |  | {"securityDailyTradeDto": {"securityId": "131", "openPrice": 556.0, "highPrice": 559.0, "lowPrice": 551.0, "totalTradeQuantity": 3243, "totalTrades": 43, "lastT ...[truncated] |
| floorsheet_first_page | yes | 0.29 |  | paging {'totalElements': 7230, 'totalPages': 362} |

## Open history dataset (Aabishkar2/nepse-data on GitHub)

- Last commit: 2026-12-03T15:20:24Z
- NABIL: 3552 daily rows, 2011-05-15 to 2026-12-03; last row {'published_date': '2026-12-03', 'open': '555.0', 'high': '565.0', 'low': '553.0', 'close': '556.5', 'per_change': '0.27', 'traded_quantity': '32375.0', 'traded_amount': '18057794.6', 'status': '1'}
- ACLBSL: 1406 daily rows, 2020-07-29 to 2026-12-03; last row {'published_date': '2026-12-03', 'open': '739.0', 'high': '750.0', 'low': '700.0', 'close': '740.0', 'per_change': '1.09', 'traded_quantity': '2437.0', 'traded_amount': '1792079.6', 'status': '1'}

## Public sites

| Site | Page | Reachable | Status | Seconds | Needed browser UA | Block signals | Detail |
|---|---|---|---|---|---|---|---|
| Sharesansar | robots.txt | yes | 200 | 0.29 | no | none | User-agent: * Disallow:  |
| Sharesansar | today-share-price | yes | 200 | 1.54 | no | none | 353 rows; Search Watch Video As of : 2026-12-03 S.No Symbol Conf. Open High Low Close LTP Close - LTP Close - LTP % VWA; ACLBSL ['1', 'ACLBSL', '41.23', '739.00', '750.00', '700.00', '740.00', '740.00', '0.00', '0.00', '735.36', '2,437.00'] |
| Merolagani | robots.txt | yes | 200 | 1.11 | no | none | real rules file: NO |
| Merolagani | LatestMarket.aspx | yes | 200 | 4.28 | no | none | 312 rows; Losers Live Trading As of 2026/12/04 11:38:00 Go to your Watchlist &rarr; Symbol LTP % Change Open High Low Qt |
| NepseAlpha | robots.txt | yes | 200 | 0.08 | no | none |  |
| NepseAlpha | homepage | yes | 200 | 1.28 | no | none |  |
| yonepse | /data/market_status.json | yes | 404 | 0.11 | no | none |  items; last-modified None |
| yonepse | /data/nepse_data.json | yes | 200 | 0.1 | no | none | 350 items; last-modified Tue, 10 Nov 2026 07:21:36 GMT |
| yonepse | /data/upcoming_ipo.json | yes | 404 | 0.1 | no | none |  items; last-modified None |

Full detail: `reports/phase0/latest.json`.
