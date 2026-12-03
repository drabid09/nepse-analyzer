# Phase 0 source probe

- Run at: 2026-12-03 05:30:42 UTC = 2026-12-03 11:15 NPT (Thursday)
- Ran from: AS8075 Microsoft Corporation in Dulles Town Center, US (IP 172.174.191.5)
- Trigger: schedule

Every value below was returned by the source during this run.

## nepalstock.com (NEPSE website API)

- TLS certificate verifies with a standard client: **yes** 
- Homepage reachable: **yes**, status 200, 1.73s, block signals: none
- robots.txt is a real rules file: NO
- API without a token: status 401 (<html><head><title>Error</title></head><body>WARNING: UNAUTHORIZED ACCESS</body></html>)
- Library used TLS verification: yes
- Requests sent: 28, HTTP statuses: {'200': 28}
- Burst of 10 quick calls: {'succeeded': 10, 'slowest_seconds': 0.27, 'errors': []}

| Call | OK | Seconds | Rows | Notes |
|---|---|---|---|---|
| market_status | yes | 1.91 |  | {"isOpen": "OPEN", "asOf": "2026-12-03T11:13:59.852379", "id": 80} |
| nepse_index | yes | 0.27 | 4 |  |
| sub_indices | yes | 0.27 | 13 |  |
| market_summary | yes | 0.27 | 4 |  |
| company_list | yes | 0.55 | 653 |  |
| security_list | yes | 0.55 | 574 |  |
| price_volume_today | yes | 0.28 | 191 |  |
| live_market | yes | 0.55 | 205 |  |
| top_gainers | yes | 0.27 | 73 |  |
| index_intraday_graph | yes | 0.54 | 40 |  |
| history_NABIL | yes | 0.84 |  | 2025-12-03 to 2026-12-02; paging {'totalElements': 228, 'totalPages': 1, 'size': 500, 'number': 0, 'last': True} |
| history_ACLBSL | yes | 0.29 |  | 2025-12-03 to 2026-12-02; paging {'totalElements': 228, 'totalPages': 1, 'size': 500, 'number': 0, 'last': True} |
| intraday_ticks_NABIL | yes | 0.27 | 8 |  |
| company_details_NABIL | yes | 0.3 |  | {"securityDailyTradeDto": {"securityId": "131", "openPrice": 555.0, "highPrice": 555.0, "lowPrice": 554.0, "totalTradeQuantity": 938, "totalTrades": 20, "lastTr ...[truncated] |
| floorsheet_first_page | yes | 0.28 |  | paging {'totalElements': 1621, 'totalPages': 82} |

## Open history dataset (Aabishkar2/nepse-data on GitHub)

- Last commit: 2026-12-02T11:22:54Z
- NABIL: 3551 daily rows, 2011-05-15 to 2026-12-02; last row {'published_date': '2026-12-02', 'open': '556.0', 'high': '560.0', 'low': '555.0', 'close': '555.0', 'per_change': '-0.18', 'traded_quantity': '49988.0', 'traded_amount': '27848268.2', 'status': '-1'}
- ACLBSL: 1405 daily rows, 2020-07-29 to 2026-12-02; last row {'published_date': '2026-12-02', 'open': '730.0', 'high': '740.0', 'low': '720.0', 'close': '732.0', 'per_change': '1.53', 'traded_quantity': '1989.0', 'traded_amount': '1445791.1', 'status': '1'}

## Public sites

| Site | Page | Reachable | Status | Seconds | Needed browser UA | Block signals | Detail |
|---|---|---|---|---|---|---|---|
| Sharesansar | robots.txt | yes | 200 | 0.05 | no | none | User-agent: * Disallow:  |
| Sharesansar | today-share-price | yes | 200 | 1.91 | no | none | 367 rows; Search Watch Video As of : 2026-12-02 S.No Symbol Conf. Open High Low Close LTP Close - LTP Close - LTP % VWA; ACLBSL ['1', 'ACLBSL', '38.17', '730.00', '740.00', '720.00', '732.00', '732.00', '0.00', '0.00', '726.89', '1,989.00'] |
| Merolagani | robots.txt | yes | 200 | 1.16 | no | none | real rules file: NO |
| Merolagani | LatestMarket.aspx | yes | 200 | 2.73 | no | none | 258 rows; Losers Live Trading As of 2026/12/03 11:14:00 Go to your Watchlist &rarr; Symbol LTP % Change Open High Low Qt |
| NepseAlpha | robots.txt | yes | 200 | 0.05 | no | none |  |
| NepseAlpha | homepage | yes | 200 | 1.13 | no | none |  |
| yonepse | /data/market_status.json | yes | 404 | 0.05 | no | none |  items; last-modified None |
| yonepse | /data/nepse_data.json | yes | 200 | 0.01 | no | none | 350 items; last-modified Tue, 10 Nov 2026 07:21:36 GMT |
| yonepse | /data/upcoming_ipo.json | yes | 404 | 0.03 | no | none |  items; last-modified None |

Full detail: `reports/phase0/latest.json`.
