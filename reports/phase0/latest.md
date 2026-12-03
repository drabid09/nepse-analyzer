# Phase 0 source probe

- Run at: 2026-12-03 10:07:49 UTC = 2026-12-03 15:52 NPT (Thursday)
- Ran from: AS8075 Microsoft Corporation in Dulles Town Center, US (IP 172.174.191.11)
- Trigger: schedule

Every value below was returned by the source during this run.

## nepalstock.com (NEPSE website API)

- TLS certificate verifies with a standard client: **yes** 
- Homepage reachable: **yes**, status 200, 1.55s, block signals: none
- robots.txt is a real rules file: NO
- API without a token: status 401 (<html><head><title>Error</title></head><body>WARNING: UNAUTHORIZED ACCESS</body></html>)
- Library used TLS verification: yes
- Requests sent: 28, HTTP statuses: {'200': 28}
- Burst of 10 quick calls: {'succeeded': 10, 'slowest_seconds': 0.26, 'errors': []}

| Call | OK | Seconds | Rows | Notes |
|---|---|---|---|---|
| market_status | yes | 1.63 |  | {"isOpen": "CLOSE", "asOf": "2026-12-03T15:00:00", "id": 80} |
| nepse_index | yes | 0.27 | 4 |  |
| sub_indices | yes | 0.27 | 13 |  |
| market_summary | yes | 0.27 | 6 |  |
| company_list | yes | 0.55 | 653 |  |
| security_list | yes | 0.54 | 574 |  |
| price_volume_today | yes | 0.29 | 278 |  |
| live_market | yes | 0.27 | 0 |  |
| top_gainers | yes | 0.27 | 104 |  |
| index_intraday_graph | yes | 0.54 | 542 |  |
| history_NABIL | yes | 0.79 |  | 2025-12-03 to 2026-12-02; paging {'totalElements': 228, 'totalPages': 1, 'size': 500, 'number': 0, 'last': True} |
| history_ACLBSL | yes | 0.27 |  | 2025-12-03 to 2026-12-02; paging {'totalElements': 228, 'totalPages': 1, 'size': 500, 'number': 0, 'last': True} |
| intraday_ticks_NABIL | yes | 0.27 | 99 |  |
| company_details_NABIL | yes | 0.27 |  | {"securityDailyTradeDto": {"securityId": "131", "openPrice": 555.0, "highPrice": 565.0, "lowPrice": 553.0, "totalTradeQuantity": 32375, "totalTrades": 259, "las ...[truncated] |
| floorsheet_first_page | yes | 0.29 |  | paging {'totalElements': 35886, 'totalPages': 1795} |

## Open history dataset (Aabishkar2/nepse-data on GitHub)

- Last commit: 2026-12-02T11:22:54Z
- NABIL: 3551 daily rows, 2011-05-15 to 2026-12-02; last row {'published_date': '2026-12-02', 'open': '556.0', 'high': '560.0', 'low': '555.0', 'close': '555.0', 'per_change': '-0.18', 'traded_quantity': '49988.0', 'traded_amount': '27848268.2', 'status': '-1'}
- ACLBSL: 1405 daily rows, 2020-07-29 to 2026-12-02; last row {'published_date': '2026-12-02', 'open': '730.0', 'high': '740.0', 'low': '720.0', 'close': '732.0', 'per_change': '1.53', 'traded_quantity': '1989.0', 'traded_amount': '1445791.1', 'status': '1'}

## Public sites

| Site | Page | Reachable | Status | Seconds | Needed browser UA | Block signals | Detail |
|---|---|---|---|---|---|---|---|
| Sharesansar | robots.txt | yes | 200 | 0.04 | no | none | User-agent: * Disallow:  |
| Sharesansar | today-share-price | yes | 200 | 0.8 | no | none | 353 rows; Search Watch Video As of : 2026-12-03 S.No Symbol Conf. Open High Low Close LTP Close - LTP Close - LTP % VWA; ACLBSL ['1', 'ACLBSL', '-', '739.00', '750.00', '700.00', '740.00', '740.00', '0.00', '0.00', '735.36', '2,437.00'] |
| Merolagani | robots.txt | yes | 200 | 1.14 | no | none | real rules file: NO |
| Merolagani | LatestMarket.aspx | yes | 200 | 4.22 | no | none | 397 rows; Losers Live Trading As of 2026/12/03 15:00:00 Go to your Watchlist &rarr; Symbol LTP % Change Open High Low Qt |
| NepseAlpha | robots.txt | yes | 200 | 0.05 | no | none |  |
| NepseAlpha | homepage | yes | 200 | 0.63 | no | none |  |
| yonepse | /data/market_status.json | yes | 404 | 0.09 | no | none |  items; last-modified None |
| yonepse | /data/nepse_data.json | yes | 200 | 0.02 | no | none | 350 items; last-modified Tue, 10 Nov 2026 07:21:36 GMT |
| yonepse | /data/upcoming_ipo.json | yes | 404 | 0.06 | no | none |  items; last-modified None |

Full detail: `reports/phase0/latest.json`.
