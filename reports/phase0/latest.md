# Phase 0 source probe

- Run at: 2026-12-21 17:50:26 UTC = 2026-12-21 23:35 NPT (Monday)
- Ran from: AS16509 Amazon.com, Inc. in Boardman, US (IP 3.42.157.124)
- Trigger: schedule

Every value below was returned by the source during this run.

## nepalstock.com (NEPSE website API)

- TLS certificate verifies with a standard client: **yes** 
- Homepage reachable: **yes**, status 200, 1.03s, block signals: none
- robots.txt is a real rules file: NO
- API without a token: status 401 (<html><head><title>Error</title></head><body>WARNING: UNAUTHORIZED ACCESS</body></html>)
- Library used TLS verification: yes
- Requests sent: 29, HTTP statuses: {'200': 29}
- Burst of 10 quick calls: {'succeeded': 10, 'slowest_seconds': 2.09, 'errors': []}

| Call | OK | Seconds | Rows | Notes |
|---|---|---|---|---|
| market_status | yes | 2.14 |  | {"isOpen": "CLOSE", "asOf": "2026-12-21T15:00:00", "id": 80} |
| nepse_index | yes | 1.06 | 4 |  |
| sub_indices | yes | 1.04 | 13 |  |
| market_summary | yes | 1.04 | 6 |  |
| company_list | yes | 1.35 | 653 |  |
| security_list | yes | 1.08 | 572 |  |
| price_volume_today | yes | 1.07 | 279 |  |
| live_market | yes | 1.08 | 0 |  |
| top_gainers | yes | 1.07 | 103 |  |
| index_intraday_graph | yes | 2.08 | 608 |  |
| history_NABIL | yes | 2.13 |  | 2025-12-21 to 2026-12-18; paging {'totalElements': 229, 'totalPages': 1, 'size': 500, 'number': 0, 'last': True} |
| history_ACLBSL | yes | 1.04 |  | 2025-12-21 to 2026-12-18; paging {'totalElements': 229, 'totalPages': 1, 'size': 500, 'number': 0, 'last': True} |
| intraday_ticks_NABIL | yes | 1.06 | 123 |  |
| company_details_NABIL | yes | 1.08 |  | {"securityDailyTradeDto": {"securityId": "131", "openPrice": 552.0, "highPrice": 554.0, "lowPrice": 549.4, "totalTradeQuantity": 45202, "totalTrades": 330, "las ...[truncated] |
| floorsheet_first_page | yes | 1.06 |  | paging {'totalElements': 34727, 'totalPages': 1737} |

## Open history dataset (Aabishkar2/nepse-data on GitHub)

- Last commit: 2026-12-18T17:55:05Z
- NABIL: 3562 daily rows, 2011-05-15 to 2026-12-18; last row {'published_date': '2026-12-18', 'open': '552.0', 'high': '552.1', 'low': '549.0', 'close': '552.0', 'per_change': '0.18', 'traded_quantity': '61953.0', 'traded_amount': '34090132.8', 'status': '0'}
- ACLBSL: 1416 daily rows, 2020-07-29 to 2026-12-18; last row {'published_date': '2026-12-18', 'open': '722.9', 'high': '722.9', 'low': '704.0', 'close': '710.0', 'per_change': '-1.66', 'traded_quantity': '1442.0', 'traded_amount': '1020843.5', 'status': '-1'}

## Public sites

| Site | Page | Reachable | Status | Seconds | Needed browser UA | Block signals | Detail |
|---|---|---|---|---|---|---|---|
| Sharesansar | robots.txt | yes | 200 | 0.27 | no | none | User-agent: * Disallow:  |
| Sharesansar | today-share-price | yes | 200 | 1.85 | no | none | 354 rows; Search Watch Video As of : 2026-12-21 S.No Symbol Conf. Open High Low Close LTP Close - LTP Close - LTP % VWA; ACLBSL ['1', 'ACLBSL', '23.93', '702.00', '706.90', '700.00', '705.00', '705.00', '0.00', '0.00', '702.15', '178.00'] |
| Merolagani | robots.txt | NO |  | 30.01 | no | none | real rules file: NO |
| Merolagani | LatestMarket.aspx | NO |  | 30.02 | no | none | 0 rows; None |
| NepseAlpha | robots.txt | yes | 200 | 0.06 | no | none |  |
| NepseAlpha | homepage | yes | 200 | 1.24 | no | none |  |
| yonepse | /data/market_status.json | yes | 404 | 0.12 | no | none |  items; last-modified None |
| yonepse | /data/nepse_data.json | yes | 200 | 0.03 | no | none | 380 items; last-modified Thu, 10 Dec 2026 02:58:30 GMT |
| yonepse | /data/upcoming_ipo.json | yes | 404 | 0.13 | no | none |  items; last-modified None |

Full detail: `reports/phase0/latest.json`.
