# Phase 0 source probe

- Run at: 2026-12-22 15:45:54 UTC = 2026-12-22 21:30 NPT (Tuesday)
- Ran from: AS8075 Microsoft Corporation in Des Moines, US (IP 52.173.179.242)
- Trigger: schedule

Every value below was returned by the source during this run.

## nepalstock.com (NEPSE website API)

- TLS certificate verifies with a standard client: **yes** 
- Homepage reachable: **yes**, status 200, 1.02s, block signals: none
- robots.txt is a real rules file: NO
- API without a token: status 401 (<html><head><title>Error</title></head><body>WARNING: UNAUTHORIZED ACCESS</body></html>)
- Library used TLS verification: yes
- Requests sent: 29, HTTP statuses: {'200': 29}
- Burst of 10 quick calls: {'succeeded': 10, 'slowest_seconds': 2.65, 'errors': []}

| Call | OK | Seconds | Rows | Notes |
|---|---|---|---|---|
| market_status | yes | 3.31 |  | {"isOpen": "CLOSE", "asOf": "2026-12-22T15:00:00", "id": 80} |
| nepse_index | yes | 1.63 | 4 |  |
| sub_indices | yes | 1.09 | 13 |  |
| market_summary | yes | 2.42 | 6 |  |
| company_list | yes | 1.34 | 653 |  |
| security_list | yes | 1.06 | 572 |  |
| price_volume_today | yes | 1.4 | 280 |  |
| live_market | yes | 1.05 | 0 |  |
| top_gainers | yes | 1.6 | 166 |  |
| index_intraday_graph | yes | 3.3 | 611 |  |
| history_NABIL | yes | 2.11 |  | 2025-12-22 to 2026-12-21; paging {'totalElements': 229, 'totalPages': 1, 'size': 500, 'number': 0, 'last': True} |
| history_ACLBSL | yes | 1.66 |  | 2025-12-22 to 2026-12-21; paging {'totalElements': 229, 'totalPages': 1, 'size': 500, 'number': 0, 'last': True} |
| intraday_ticks_NABIL | yes | 1.06 | 96 |  |
| company_details_NABIL | yes | 1.66 |  | {"securityDailyTradeDto": {"securityId": "131", "openPrice": 552.0, "highPrice": 553.0, "lowPrice": 550.0, "totalTradeQuantity": 27667, "totalTrades": 205, "las ...[truncated] |
| floorsheet_first_page | yes | 1.09 |  | paging {'totalElements': 37707, 'totalPages': 1886} |

## Open history dataset (Aabishkar2/nepse-data on GitHub)

- Last commit: 2026-12-21T21:19:38Z
- NABIL: 3563 daily rows, 2011-05-15 to 2026-12-21; last row {'published_date': '2026-12-21', 'open': '552.0', 'high': '554.0', 'low': '549.4', 'close': '552.0', 'per_change': '0.0', 'traded_quantity': '45202.0', 'traded_amount': '24910693.67', 'status': '0'}
- ACLBSL: 1417 daily rows, 2020-07-29 to 2026-12-21; last row {'published_date': '2026-12-21', 'open': '702.0', 'high': '706.9', 'low': '700.0', 'close': '705.0', 'per_change': '-0.7', 'traded_quantity': '178.0', 'traded_amount': '124983.3', 'status': '1'}

## Public sites

| Site | Page | Reachable | Status | Seconds | Needed browser UA | Block signals | Detail |
|---|---|---|---|---|---|---|---|
| Sharesansar | robots.txt | yes | 200 | 0.19 | no | none | User-agent: * Disallow:  |
| Sharesansar | today-share-price | yes | 200 | 2.51 | no | none | 363 rows; Search Watch Video As of : 2026-12-22 S.No Symbol Conf. Open High Low Close LTP Close - LTP Close - LTP % VWA; ACLBSL ['1', 'ACLBSL', '30.66', '700.00', '710.00', '696.00', '710.00', '710.00', '0.00', '0.00', '701.44', '1,115.00'] |
| Merolagani | robots.txt | yes | 200 | 1.09 | no | none | real rules file: NO |
| Merolagani | LatestMarket.aspx | yes | 200 | 2.46 | no | none | 407 rows; Losers Live Trading As of 2026/12/22 15:00:00 Go to your Watchlist &rarr; Symbol LTP % Change Open High Low Qt |
| NepseAlpha | robots.txt | yes | 200 | 0.41 | no | none |  |
| NepseAlpha | homepage | yes | 200 | 1.22 | no | none |  |
| yonepse | /data/market_status.json | yes | 404 | 0.13 | no | none |  items; last-modified None |
| yonepse | /data/nepse_data.json | yes | 200 | 0.09 | no | none | 380 items; last-modified Thu, 10 Dec 2026 02:58:30 GMT |
| yonepse | /data/upcoming_ipo.json | yes | 404 | 0.11 | no | none |  items; last-modified None |

Full detail: `reports/phase0/latest.json`.
