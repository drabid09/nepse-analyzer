# Phase 0 source probe

- Run at: 2026-12-04 16:52:39 UTC = 2026-12-04 22:37 NPT (Friday)
- Ran from: AS8075 Microsoft Corporation in Des Moines, US (IP 52.176.19.197)
- Trigger: schedule

Every value below was returned by the source during this run.

## nepalstock.com (NEPSE website API)

- TLS certificate verifies with a standard client: **yes** 
- Homepage reachable: **yes**, status 200, 1.6s, block signals: none
- robots.txt is a real rules file: NO
- API without a token: status 401 (<html><head><title>Error</title></head><body>WARNING: UNAUTHORIZED ACCESS</body></html>)
- Library used TLS verification: yes
- Requests sent: 28, HTTP statuses: {'200': 28}
- Burst of 10 quick calls: {'succeeded': 10, 'slowest_seconds': 0.27, 'errors': []}

| Call | OK | Seconds | Rows | Notes |
|---|---|---|---|---|
| market_status | yes | 1.59 |  | {"isOpen": "CLOSE", "asOf": "2026-12-04T15:00:00", "id": 80} |
| nepse_index | yes | 0.27 | 4 |  |
| sub_indices | yes | 0.27 | 13 |  |
| market_summary | yes | 0.27 | 6 |  |
| company_list | yes | 0.55 | 653 |  |
| security_list | yes | 0.53 | 574 |  |
| price_volume_today | yes | 0.29 | 280 |  |
| live_market | yes | 0.27 | 0 |  |
| top_gainers | yes | 0.27 | 101 |  |
| index_intraday_graph | yes | 0.54 | 609 |  |
| history_NABIL | yes | 0.81 |  | 2025-12-07 to 2026-12-03; paging {'totalElements': 228, 'totalPages': 1, 'size': 500, 'number': 0, 'last': True} |
| history_ACLBSL | yes | 0.28 |  | 2025-12-07 to 2026-12-03; paging {'totalElements': 228, 'totalPages': 1, 'size': 500, 'number': 0, 'last': True} |
| intraday_ticks_NABIL | yes | 0.28 | 104 |  |
| company_details_NABIL | yes | 0.29 |  | {"securityDailyTradeDto": {"securityId": "131", "openPrice": 556.0, "highPrice": 559.0, "lowPrice": 549.0, "totalTradeQuantity": 40921, "totalTrades": 373, "las ...[truncated] |
| floorsheet_first_page | yes | 0.3 |  | paging {'totalElements': 39930, 'totalPages': 1997} |

## Open history dataset (Aabishkar2/nepse-data on GitHub)

- Last commit: 2026-12-03T15:20:24Z
- NABIL: 3552 daily rows, 2011-05-15 to 2026-12-03; last row {'published_date': '2026-12-03', 'open': '555.0', 'high': '565.0', 'low': '553.0', 'close': '556.5', 'per_change': '0.27', 'traded_quantity': '32375.0', 'traded_amount': '18057794.6', 'status': '1'}
- ACLBSL: 1406 daily rows, 2020-07-29 to 2026-12-03; last row {'published_date': '2026-12-03', 'open': '739.0', 'high': '750.0', 'low': '700.0', 'close': '740.0', 'per_change': '1.09', 'traded_quantity': '2437.0', 'traded_amount': '1792079.6', 'status': '1'}

## Public sites

| Site | Page | Reachable | Status | Seconds | Needed browser UA | Block signals | Detail |
|---|---|---|---|---|---|---|---|
| Sharesansar | robots.txt | yes | 200 | 0.16 | no | none | User-agent: * Disallow:  |
| Sharesansar | today-share-price | yes | 200 | 1.48 | no | none | 362 rows; Search Watch Video As of : 2026-12-04 S.No Symbol Conf. Open High Low Close LTP Close - LTP Close - LTP % VWA; ACLBSL ['1', 'ACLBSL', '32.91', '741.00', '741.00', '706.00', '706.00', '706.00', '0.00', '0.00', '728.04', '1,357.00'] |
| Merolagani | robots.txt | yes | 200 | 1.24 | no | none | real rules file: NO |
| Merolagani | LatestMarket.aspx | yes | 200 | 3.72 | no | none | 406 rows; Losers Live Trading As of 2026/12/04 15:00:00 Go to your Watchlist &rarr; Symbol LTP % Change Open High Low Qt |
| NepseAlpha | robots.txt | yes | 200 | 0.41 | no | none |  |
| NepseAlpha | homepage | yes | 200 | 1.2 | no | none |  |
| yonepse | /data/market_status.json | yes | 404 | 0.14 | no | none |  items; last-modified None |
| yonepse | /data/nepse_data.json | yes | 200 | 0.04 | no | none | 350 items; last-modified Tue, 10 Nov 2026 07:21:36 GMT |
| yonepse | /data/upcoming_ipo.json | yes | 404 | 0.09 | no | none |  items; last-modified None |

Full detail: `reports/phase0/latest.json`.
