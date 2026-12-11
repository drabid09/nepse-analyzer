# Phase 0 source probe

- Run at: 2026-12-11 01:26:23 UTC = 2026-12-11 07:11 NPT (Friday)
- Ran from: AS8075 Microsoft Corporation in San Antonio, US (IP 20.64.67.86)
- Trigger: schedule

Every value below was returned by the source during this run.

## nepalstock.com (NEPSE website API)

- TLS certificate verifies with a standard client: **yes** 
- Homepage reachable: **yes**, status 200, 1.33s, block signals: none
- robots.txt is a real rules file: NO
- API without a token: status 401 (<html><head><title>Error</title></head><body>WARNING: UNAUTHORIZED ACCESS</body></html>)
- Library used TLS verification: yes
- Requests sent: 28, HTTP statuses: {'200': 28}
- Burst of 10 quick calls: {'succeeded': 10, 'slowest_seconds': 0.3, 'errors': []}

| Call | OK | Seconds | Rows | Notes |
|---|---|---|---|---|
| market_status | yes | 1.88 |  | {"isOpen": "CLOSE", "asOf": "2026-12-10T15:00:00", "id": 80} |
| nepse_index | yes | 0.26 | 4 |  |
| sub_indices | yes | 0.26 | 13 |  |
| market_summary | yes | 0.26 | 6 |  |
| company_list | yes | 0.53 | 653 |  |
| security_list | yes | 0.53 | 574 |  |
| price_volume_today | yes | 0.29 | 279 |  |
| live_market | yes | 0.26 | 0 |  |
| top_gainers | yes | 0.27 | 184 |  |
| index_intraday_graph | yes | 0.53 | 609 |  |
| history_NABIL | yes | 0.8 |  | 2025-12-10 to 2026-12-09; paging {'totalElements': 229, 'totalPages': 1, 'size': 500, 'number': 0, 'last': True} |
| history_ACLBSL | yes | 0.27 |  | 2025-12-10 to 2026-12-09; paging {'totalElements': 229, 'totalPages': 1, 'size': 500, 'number': 0, 'last': True} |
| intraday_ticks_NABIL | yes | 0.27 | 98 |  |
| company_details_NABIL | yes | 0.29 |  | {"securityDailyTradeDto": {"securityId": "131", "openPrice": 552.5, "highPrice": 568.0, "lowPrice": 550.0, "totalTradeQuantity": 41921, "totalTrades": 293, "las ...[truncated] |
| floorsheet_first_page | yes | 0.31 |  | paging {'totalElements': 37177, 'totalPages': 1859} |

## Open history dataset (Aabishkar2/nepse-data on GitHub)

- Last commit: 2026-12-10T03:46:38Z
- NABIL: 3556 daily rows, 2011-05-15 to 2026-12-09; last row {'published_date': '2026-12-09', 'open': '550.0', 'high': '553.0', 'low': '548.0', 'close': '552.5', 'per_change': '0.27', 'traded_quantity': '46881.0', 'traded_amount': '25789931.9', 'status': '1'}
- ACLBSL: 1410 daily rows, 2020-07-29 to 2026-12-09; last row {'published_date': '2026-12-09', 'open': '735.0', 'high': '735.0', 'low': '720.0', 'close': '720.0', 'per_change': '-1.37', 'traded_quantity': '1374.0', 'traded_amount': '992890.0', 'status': '-1'}

## Public sites

| Site | Page | Reachable | Status | Seconds | Needed browser UA | Block signals | Detail |
|---|---|---|---|---|---|---|---|
| Sharesansar | robots.txt | yes | 200 | 0.18 | no | none | User-agent: * Disallow:  |
| Sharesansar | today-share-price | yes | 200 | 1.14 | no | none | 363 rows; Search Watch Video As of : 2026-12-10 S.No Symbol Conf. Open High Low Close LTP Close - LTP Close - LTP % VWA; ACLBSL ['1', 'ACLBSL', '31.75', '710.00', '740.00', '710.00', '728.00', '728.00', '0.00', '0.00', '718.97', '754.00'] |
| Merolagani | robots.txt | yes | 200 | 1.21 | no | none | real rules file: NO |
| Merolagani | LatestMarket.aspx | yes | 200 | 2.79 | no | none | 407 rows; Losers Live Trading As of 2026/12/10 15:00:00 Go to your Watchlist &rarr; Symbol LTP % Change Open High Low Qt |
| NepseAlpha | robots.txt | yes | 200 | 0.07 | no | none |  |
| NepseAlpha | homepage | yes | 200 | 1.28 | no | none |  |
| yonepse | /data/market_status.json | yes | 404 | 0.28 | no | none |  items; last-modified None |
| yonepse | /data/nepse_data.json | yes | 200 | 0.06 | no | none | 380 items; last-modified Thu, 10 Dec 2026 02:58:30 GMT |
| yonepse | /data/upcoming_ipo.json | yes | 404 | 0.11 | no | none |  items; last-modified None |

Full detail: `reports/phase0/latest.json`.
