# Phase 0 source probe

- Run at: 2026-12-18 11:33:50 UTC = 2026-12-18 17:18 NPT (Friday)
- Ran from: AS8075 Microsoft Corporation in Chicago, US (IP 172.149.56.196)
- Trigger: schedule

Every value below was returned by the source during this run.

## nepalstock.com (NEPSE website API)

- TLS certificate verifies with a standard client: **yes** 
- Homepage reachable: **yes**, status 200, 1.51s, block signals: none
- robots.txt is a real rules file: NO
- API without a token: status 401 (<html><head><title>Error</title></head><body>WARNING: UNAUTHORIZED ACCESS</body></html>)
- Library used TLS verification: yes
- Requests sent: 29, HTTP statuses: {'200': 29}
- Burst of 10 quick calls: {'succeeded': 10, 'slowest_seconds': 1.68, 'errors': []}

| Call | OK | Seconds | Rows | Notes |
|---|---|---|---|---|
| market_status | yes | 2.61 |  | {"isOpen": "CLOSE", "asOf": "2026-12-18T15:00:00", "id": 80} |
| nepse_index | yes | 1.58 | 4 |  |
| sub_indices | yes | 4.01 | 13 |  |
| market_summary | yes | 1.31 | 6 |  |
| company_list | yes | 1.9 | 653 |  |
| security_list | yes | 1.26 | 572 |  |
| price_volume_today | yes | 1.65 | 280 |  |
| live_market | yes | 1.31 | 0 |  |
| top_gainers | yes | 1.58 | 159 |  |
| index_intraday_graph | yes | 3.16 | 610 |  |
| history_NABIL | yes | 3.18 |  | 2025-12-18 to 2026-12-17; paging {'totalElements': 229, 'totalPages': 1, 'size': 500, 'number': 0, 'last': True} |
| history_ACLBSL | yes | 1.3 |  | 2025-12-18 to 2026-12-17; paging {'totalElements': 229, 'totalPages': 1, 'size': 500, 'number': 0, 'last': True} |
| intraday_ticks_NABIL | yes | 1.61 | 110 |  |
| company_details_NABIL | yes | 2.94 |  | {"securityDailyTradeDto": {"securityId": "131", "openPrice": 552.0, "highPrice": 552.1, "lowPrice": 549.0, "totalTradeQuantity": 61953, "totalTrades": 309, "las ...[truncated] |
| floorsheet_first_page | yes | 1.67 |  | paging {'totalElements': 29992, 'totalPages': 1500} |

## Open history dataset (Aabishkar2/nepse-data on GitHub)

- Last commit: 2026-12-17T18:05:50Z
- NABIL: 3561 daily rows, 2011-05-15 to 2026-12-17; last row {'published_date': '2026-12-17', 'open': '553.0', 'high': '555.0', 'low': '550.0', 'close': '551.0', 'per_change': '-0.18', 'traded_quantity': '16128.0', 'traded_amount': '8891393.1', 'status': '-1'}
- ACLBSL: 1415 daily rows, 2020-07-29 to 2026-12-17; last row {'published_date': '2026-12-17', 'open': '706.0', 'high': '722.1', 'low': '706.0', 'close': '722.0', 'per_change': '0.14', 'traded_quantity': '668.0', 'traded_amount': '475324.7', 'status': '1'}

## Public sites

| Site | Page | Reachable | Status | Seconds | Needed browser UA | Block signals | Detail |
|---|---|---|---|---|---|---|---|
| Sharesansar | robots.txt | yes | 200 | 0.14 | no | none | User-agent: * Disallow:  |
| Sharesansar | today-share-price | yes | 200 | 1.08 | no | none | 361 rows; Search Watch Video As of : 2026-12-18 S.No Symbol Conf. Open High Low Close LTP Close - LTP Close - LTP % VWA; ACLBSL ['1', 'ACLBSL', '33.34', '722.90', '722.90', '704.00', '710.00', '710.00', '0.00', '0.00', '707.94', '1,442.00'] |
| Merolagani | robots.txt | yes | 200 | 1.11 | no | none | real rules file: NO |
| Merolagani | LatestMarket.aspx | yes | 200 | 1.99 | no | none | 405 rows; Losers Live Trading As of 2026/12/18 15:00:00 Go to your Watchlist &rarr; Symbol LTP % Change Open High Low Qt |
| NepseAlpha | robots.txt | yes | 200 | 0.03 | no | none |  |
| NepseAlpha | homepage | yes | 200 | 0.69 | no | none |  |
| yonepse | /data/market_status.json | yes | 404 | 0.07 | no | none |  items; last-modified None |
| yonepse | /data/nepse_data.json | yes | 200 | 0.02 | no | none | 380 items; last-modified Thu, 10 Dec 2026 02:58:30 GMT |
| yonepse | /data/upcoming_ipo.json | yes | 404 | 0.06 | no | none |  items; last-modified None |

Full detail: `reports/phase0/latest.json`.
