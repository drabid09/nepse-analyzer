# Phase 0 source probe

- Run at: 2026-12-16 03:39:07 UTC = 2026-12-16 09:24 NPT (Wednesday)
- Ran from: AS8075 Microsoft Corporation in Des Moines, US (IP 52.230.164.162)
- Trigger: schedule

Every value below was returned by the source during this run.

## nepalstock.com (NEPSE website API)

- TLS certificate verifies with a standard client: **yes** 
- Homepage reachable: **yes**, status 200, 1.56s, block signals: none
- robots.txt is a real rules file: NO
- API without a token: status 401 (<html><head><title>Error</title></head><body>WARNING: UNAUTHORIZED ACCESS</body></html>)
- Library used TLS verification: yes
- Requests sent: 29, HTTP statuses: {'200': 29}
- Burst of 10 quick calls: {'succeeded': 10, 'slowest_seconds': 2.34, 'errors': []}

| Call | OK | Seconds | Rows | Notes |
|---|---|---|---|---|
| market_status | yes | 3.13 |  | {"isOpen": "CLOSE", "asOf": "2026-12-15T15:00:00", "id": 80} |
| nepse_index | yes | 1.58 | 4 |  |
| sub_indices | yes | 1.6 | 13 |  |
| market_summary | yes | 1.57 | 6 |  |
| company_list | yes | 1.94 | 653 |  |
| security_list | yes | 1.6 | 574 |  |
| price_volume_today | yes | 1.11 | 280 |  |
| live_market | yes | 1.59 | 0 |  |
| top_gainers | yes | 1.55 | 147 |  |
| index_intraday_graph | yes | 2.32 | 610 |  |
| history_NABIL | yes | 2.05 |  | 2025-12-16 to 2026-12-15; paging {'totalElements': 229, 'totalPages': 1, 'size': 500, 'number': 0, 'last': True} |
| history_ACLBSL | yes | 1.04 |  | 2025-12-16 to 2026-12-15; paging {'totalElements': 229, 'totalPages': 1, 'size': 500, 'number': 0, 'last': True} |
| intraday_ticks_NABIL | yes | 1.0 | 98 |  |
| company_details_NABIL | yes | 1.05 |  | {"securityDailyTradeDto": {"securityId": "131", "openPrice": 555.0, "highPrice": 555.0, "lowPrice": 548.2, "totalTradeQuantity": 34284, "totalTrades": 227, "las ...[truncated] |
| floorsheet_first_page | yes | 1.58 |  | paging {'totalElements': 33395, 'totalPages': 1670} |

## Open history dataset (Aabishkar2/nepse-data on GitHub)

- Last commit: 2026-12-15T10:21:56Z
- NABIL: 3559 daily rows, 2011-05-15 to 2026-12-15; last row {'published_date': '2026-12-15', 'open': '555.0', 'high': '555.0', 'low': '548.2', 'close': '549.9', 'per_change': '-0.02', 'traded_quantity': '34284.0', 'traded_amount': '18852469.6', 'status': '-1'}
- ACLBSL: 1413 daily rows, 2020-07-29 to 2026-12-15; last row {'published_date': '2026-12-15', 'open': '735.0', 'high': '735.0', 'low': '728.0', 'close': '728.0', 'per_change': '-0.08', 'traded_quantity': '759.0', 'traded_amount': '553807.0', 'status': '-1'}

## Public sites

| Site | Page | Reachable | Status | Seconds | Needed browser UA | Block signals | Detail |
|---|---|---|---|---|---|---|---|
| Sharesansar | robots.txt | yes | 200 | 0.15 | no | none | User-agent: * Disallow:  |
| Sharesansar | today-share-price | yes | 200 | 1.16 | no | none | 357 rows; Search Watch Video As of : 2026-12-15 S.No Symbol Conf. Open High Low Close LTP Close - LTP Close - LTP % VWA; ACLBSL ['1', 'ACLBSL', '33.92', '735.00', '735.00', '728.00', '728.00', '728.00', '0.00', '0.00', '729.65', '759.00'] |
| Merolagani | robots.txt | yes | 200 | 1.13 | no | none | real rules file: NO |
| Merolagani | LatestMarket.aspx | yes | 200 | 4.77 | no | none | 401 rows; Losers Live Trading As of 2026/12/15 15:00:00 Go to your Watchlist &rarr; Symbol LTP % Change Open High Low Qt |
| NepseAlpha | robots.txt | yes | 200 | 0.05 | no | none |  |
| NepseAlpha | homepage | yes | 200 | 1.22 | no | none |  |
| yonepse | /data/market_status.json | yes | 404 | 0.13 | no | none |  items; last-modified None |
| yonepse | /data/nepse_data.json | yes | 200 | 0.11 | no | none | 380 items; last-modified Thu, 10 Dec 2026 02:58:30 GMT |
| yonepse | /data/upcoming_ipo.json | yes | 404 | 0.13 | no | none |  items; last-modified None |

Full detail: `reports/phase0/latest.json`.
