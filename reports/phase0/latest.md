# Phase 0 source probe

- Run at: 2026-12-17 15:00:02 UTC = 2026-12-17 20:45 NPT (Thursday)
- Ran from: AS8075 Microsoft Corporation in Québec, CA (IP 20.175.24.38)
- Trigger: schedule

Every value below was returned by the source during this run.

## nepalstock.com (NEPSE website API)

- TLS certificate verifies with a standard client: **yes** 
- Homepage reachable: **yes**, status 200, 1.71s, block signals: none
- robots.txt is a real rules file: NO
- API without a token: status 401 (<html><head><title>Error</title></head><body>WARNING: UNAUTHORIZED ACCESS</body></html>)
- Library used TLS verification: yes
- Requests sent: 29, HTTP statuses: {'200': 29}
- Burst of 10 quick calls: {'succeeded': 10, 'slowest_seconds': 2.09, 'errors': []}

| Call | OK | Seconds | Rows | Notes |
|---|---|---|---|---|
| market_status | yes | 2.6 |  | {"isOpen": "CLOSE", "asOf": "2026-12-17T15:00:00", "id": 80} |
| nepse_index | yes | 1.07 | 4 |  |
| sub_indices | yes | 1.01 | 13 |  |
| market_summary | yes | 1.08 | 6 |  |
| company_list | yes | 1.19 | 653 |  |
| security_list | yes | 1.07 | 574 |  |
| price_volume_today | yes | 1.05 | 280 |  |
| live_market | yes | 1.01 | 0 |  |
| top_gainers | yes | 1.03 | 128 |  |
| index_intraday_graph | yes | 2.13 | 609 |  |
| history_NABIL | yes | 2.22 |  | 2025-12-17 to 2026-12-16; paging {'totalElements': 229, 'totalPages': 1, 'size': 500, 'number': 0, 'last': True} |
| history_ACLBSL | yes | 1.05 |  | 2025-12-17 to 2026-12-16; paging {'totalElements': 229, 'totalPages': 1, 'size': 500, 'number': 0, 'last': True} |
| intraday_ticks_NABIL | yes | 1.0 | 98 |  |
| company_details_NABIL | yes | 1.08 |  | {"securityDailyTradeDto": {"securityId": "131", "openPrice": 553.0, "highPrice": 555.0, "lowPrice": 550.0, "totalTradeQuantity": 16128, "totalTrades": 197, "las ...[truncated] |
| floorsheet_first_page | yes | 1.17 |  | paging {'totalElements': 29314, 'totalPages': 1466} |

## Open history dataset (Aabishkar2/nepse-data on GitHub)

- Last commit: 2026-12-16T21:26:18Z
- NABIL: 3560 daily rows, 2011-05-15 to 2026-12-16; last row {'published_date': '2026-12-16', 'open': '555.0', 'high': '555.0', 'low': '549.0', 'close': '552.0', 'per_change': '0.38', 'traded_quantity': '26851.0', 'traded_amount': '14809657.5', 'status': '-1'}
- ACLBSL: 1414 daily rows, 2020-07-29 to 2026-12-16; last row {'published_date': '2026-12-16', 'open': '730.0', 'high': '730.0', 'low': '720.0', 'close': '721.0', 'per_change': '-0.96', 'traded_quantity': '1673.0', 'traded_amount': '1209110.0', 'status': '-1'}

## Public sites

| Site | Page | Reachable | Status | Seconds | Needed browser UA | Block signals | Detail |
|---|---|---|---|---|---|---|---|
| Sharesansar | robots.txt | yes | 200 | 0.11 | no | none | User-agent: * Disallow:  |
| Sharesansar | today-share-price | yes | 200 | 2.14 | no | none | 352 rows; Search Watch Video As of : 2026-12-17 S.No Symbol Conf. Open High Low Close LTP Close - LTP Close - LTP % VWA; ACLBSL ['1', 'ACLBSL', '33.02', '706.00', '722.10', '706.00', '722.00', '722.00', '0.00', '0.00', '711.56', '668.00'] |
| Merolagani | robots.txt | yes | 200 | 0.89 | no | none | real rules file: NO |
| Merolagani | LatestMarket.aspx | yes | 200 | 3.93 | no | none | 396 rows; Losers Live Trading As of 2026/12/17 15:00:00 Go to your Watchlist &rarr; Symbol LTP % Change Open High Low Qt |
| NepseAlpha | robots.txt | yes | 200 | 0.07 | no | none |  |
| NepseAlpha | homepage | yes | 200 | 1.23 | no | none |  |
| yonepse | /data/market_status.json | yes | 404 | 0.13 | no | none |  items; last-modified None |
| yonepse | /data/nepse_data.json | yes | 200 | 0.06 | no | none | 380 items; last-modified Thu, 10 Dec 2026 02:58:30 GMT |
| yonepse | /data/upcoming_ipo.json | yes | 404 | 0.09 | no | none |  items; last-modified None |

Full detail: `reports/phase0/latest.json`.
