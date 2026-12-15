# Phase 0 source probe

- Run at: 2026-12-15 04:55:56 UTC = 2026-12-15 10:40 NPT (Tuesday)
- Ran from: AS8075 Microsoft Corporation in San Jose, US (IP 52.157.36.35)
- Trigger: schedule

Every value below was returned by the source during this run.

## nepalstock.com (NEPSE website API)

- TLS certificate verifies with a standard client: **yes** 
- Homepage reachable: **yes**, status 200, 1.63s, block signals: none
- robots.txt is a real rules file: NO
- API without a token: status 401 (<html><head><title>Error</title></head><body>WARNING: UNAUTHORIZED ACCESS</body></html>)
- Library used TLS verification: yes
- Requests sent: 29, HTTP statuses: {'200': 29}
- Burst of 10 quick calls: {'succeeded': 10, 'slowest_seconds': 2.73, 'errors': []}

| Call | OK | Seconds | Rows | Notes |
|---|---|---|---|---|
| market_status | yes | 2.69 |  | {"isOpen": "CLOSE", "asOf": "2026-12-14T14:59:59.967694", "id": 80} |
| nepse_index | yes | 1.6 | 4 |  |
| sub_indices | yes | 1.33 | 13 |  |
| market_summary | yes | 1.04 | 6 |  |
| company_list | yes | 1.34 | 653 |  |
| security_list | yes | 1.36 | 574 |  |
| price_volume_today | yes | 1.34 | 280 |  |
| live_market | yes | 1.31 | 0 |  |
| top_gainers | yes | 1.08 | 93 |  |
| index_intraday_graph | yes | 2.08 | 609 |  |
| history_NABIL | yes | 2.14 |  | 2025-12-15 to 2026-12-14; paging {'totalElements': 229, 'totalPages': 1, 'size': 500, 'number': 0, 'last': True} |
| history_ACLBSL | yes | 1.05 |  | 2025-12-15 to 2026-12-14; paging {'totalElements': 229, 'totalPages': 1, 'size': 500, 'number': 0, 'last': True} |
| intraday_ticks_NABIL | yes | 1.18 | 96 |  |
| company_details_NABIL | yes | 1.12 |  | {"securityDailyTradeDto": {"securityId": "131", "openPrice": 550.0, "highPrice": 555.0, "lowPrice": 545.0, "totalTradeQuantity": 70116, "totalTrades": 346, "las ...[truncated] |
| floorsheet_first_page | yes | 1.06 |  | paging {'totalElements': 36353, 'totalPages': 1818} |

## Open history dataset (Aabishkar2/nepse-data on GitHub)

- Last commit: 2026-12-12T06:11:53Z
- NABIL: 3558 daily rows, 2011-05-15 to 2026-12-11; last row {'published_date': '2026-12-11', 'open': '555.0', 'high': '555.9', 'low': '551.0', 'close': '554.0', 'per_change': '-0.23', 'traded_quantity': '32927.0', 'traded_amount': '18239949.0', 'status': '-1'}
- ACLBSL: 1412 daily rows, 2020-07-29 to 2026-12-11; last row {'published_date': '2026-12-11', 'open': '739.7', 'high': '739.7', 'low': '714.0', 'close': '724.0', 'per_change': '-0.55', 'traded_quantity': '1533.0', 'traded_amount': '1097744.3', 'status': '-1'}

## Public sites

| Site | Page | Reachable | Status | Seconds | Needed browser UA | Block signals | Detail |
|---|---|---|---|---|---|---|---|
| Sharesansar | robots.txt | yes | 200 | 0.31 | no | none | User-agent: * Disallow:  |
| Sharesansar | today-share-price | yes | 200 | 3.81 | no | none | 358 rows; Search Watch Video As of : 2026-12-14 S.No Symbol Conf. Open High Low Close LTP Close - LTP Close - LTP % VWA; ACLBSL ['1', 'ACLBSL', '30.56', '734.90', '734.90', '722.00', '728.60', '728.60', '0.00', '0.00', '726.72', '293.00'] |
| Merolagani | robots.txt | yes | 200 | 1.1 | no | none | real rules file: NO |
| Merolagani | LatestMarket.aspx | yes | 200 | 4.38 | no | none | 402 rows; Losers Live Trading As of 2026/12/14 15:00:00 Go to your Watchlist &rarr; Symbol LTP % Change Open High Low Qt |
| NepseAlpha | robots.txt | yes | 200 | 0.08 | no | none |  |
| NepseAlpha | homepage | yes | 200 | 1.25 | no | none |  |
| yonepse | /data/market_status.json | yes | 404 | 0.12 | no | none |  items; last-modified None |
| yonepse | /data/nepse_data.json | yes | 200 | 0.1 | no | none | 380 items; last-modified Thu, 10 Dec 2026 02:58:29 GMT |
| yonepse | /data/upcoming_ipo.json | yes | 404 | 0.1 | no | none |  items; last-modified None |

Full detail: `reports/phase0/latest.json`.
