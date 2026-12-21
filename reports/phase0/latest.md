# Phase 0 source probe

- Run at: 2026-12-21 13:27:35 UTC = 2026-12-21 19:12 NPT (Monday)
- Ran from: AS8075 Microsoft Corporation in Moses Lake, US (IP 52.233.87.83)
- Trigger: schedule

Every value below was returned by the source during this run.

## nepalstock.com (NEPSE website API)

- TLS certificate verifies with a standard client: **yes** 
- Homepage reachable: **yes**, status 200, 1.3s, block signals: none
- robots.txt is a real rules file: NO
- API without a token: status 401 (<html><head><title>Error</title></head><body>WARNING: UNAUTHORIZED ACCESS</body></html>)
- Library used TLS verification: yes
- Requests sent: 29, HTTP statuses: {'200': 29}
- Burst of 10 quick calls: {'succeeded': 10, 'slowest_seconds': 2.03, 'errors': []}

| Call | OK | Seconds | Rows | Notes |
|---|---|---|---|---|
| market_status | yes | 2.61 |  | {"isOpen": "CLOSE", "asOf": "2026-12-21T15:00:00", "id": 80} |
| nepse_index | yes | 1.28 | 4 |  |
| sub_indices | yes | 1.03 | 13 |  |
| market_summary | yes | 1.29 | 6 |  |
| company_list | yes | 1.28 | 653 |  |
| security_list | yes | 1.3 | 572 |  |
| price_volume_today | yes | 1.61 | 279 |  |
| live_market | yes | 1.02 | 0 |  |
| top_gainers | yes | 1.54 | 103 |  |
| index_intraday_graph | yes | 2.59 | 608 |  |
| history_NABIL | yes | 2.32 |  | 2025-12-21 to 2026-12-18; paging {'totalElements': 229, 'totalPages': 1, 'size': 500, 'number': 0, 'last': True} |
| history_ACLBSL | yes | 1.02 |  | 2025-12-21 to 2026-12-18; paging {'totalElements': 229, 'totalPages': 1, 'size': 500, 'number': 0, 'last': True} |
| intraday_ticks_NABIL | yes | 1.03 | 123 |  |
| company_details_NABIL | yes | 1.6 |  | {"securityDailyTradeDto": {"securityId": "131", "openPrice": 552.0, "highPrice": 554.0, "lowPrice": 549.4, "totalTradeQuantity": 45202, "totalTrades": 330, "las ...[truncated] |
| floorsheet_first_page | yes | 1.61 |  | paging {'totalElements': 34727, 'totalPages': 1737} |

## Open history dataset (Aabishkar2/nepse-data on GitHub)

- Last commit: 2026-12-18T17:55:05Z
- NABIL: 3562 daily rows, 2011-05-15 to 2026-12-18; last row {'published_date': '2026-12-18', 'open': '552.0', 'high': '552.1', 'low': '549.0', 'close': '552.0', 'per_change': '0.18', 'traded_quantity': '61953.0', 'traded_amount': '34090132.8', 'status': '0'}
- ACLBSL: 1416 daily rows, 2020-07-29 to 2026-12-18; last row {'published_date': '2026-12-18', 'open': '722.9', 'high': '722.9', 'low': '704.0', 'close': '710.0', 'per_change': '-1.66', 'traded_quantity': '1442.0', 'traded_amount': '1020843.5', 'status': '-1'}

## Public sites

| Site | Page | Reachable | Status | Seconds | Needed browser UA | Block signals | Detail |
|---|---|---|---|---|---|---|---|
| Sharesansar | robots.txt | yes | 200 | 0.3 | no | none | User-agent: * Disallow:  |
| Sharesansar | today-share-price | yes | 200 | 2.11 | no | none | 354 rows; Search Watch Video As of : 2026-12-21 S.No Symbol Conf. Open High Low Close LTP Close - LTP Close - LTP % VWA; ACLBSL ['1', 'ACLBSL', '23.93', '702.00', '706.90', '700.00', '705.00', '705.00', '0.00', '0.00', '702.15', '178.00'] |
| Merolagani | robots.txt | yes | 200 | 1.07 | no | none | real rules file: NO |
| Merolagani | LatestMarket.aspx | yes | 200 | 3.1 | no | none | 398 rows; Losers Live Trading As of 2026/12/21 15:00:00 Go to your Watchlist &rarr; Symbol LTP % Change Open High Low Qt |
| NepseAlpha | robots.txt | yes | 200 | 0.05 | no | none |  |
| NepseAlpha | homepage | yes | 200 | 0.62 | no | none |  |
| yonepse | /data/market_status.json | yes | 404 | 0.13 | no | none |  items; last-modified None |
| yonepse | /data/nepse_data.json | yes | 200 | 0.14 | no | none | 380 items; last-modified Thu, 10 Dec 2026 02:58:29 GMT |
| yonepse | /data/upcoming_ipo.json | yes | 404 | 0.13 | no | none |  items; last-modified None |

Full detail: `reports/phase0/latest.json`.
