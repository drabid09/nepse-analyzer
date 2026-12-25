# Phase 0 source probe

- Run at: 2026-12-25 15:37:50 UTC = 2026-12-25 21:22 NPT (Friday)
- Ran from: AS8075 Microsoft Corporation in San Antonio, US (IP 40.124.167.8)
- Trigger: schedule

Every value below was returned by the source during this run.

## nepalstock.com (NEPSE website API)

- TLS certificate verifies with a standard client: **yes** 
- Homepage reachable: **yes**, status 200, 1.64s, block signals: none
- robots.txt is a real rules file: NO
- API without a token: status 401 (<html><head><title>Error</title></head><body>WARNING: UNAUTHORIZED ACCESS</body></html>)
- Library used TLS verification: yes
- Requests sent: 30, HTTP statuses: {'200': 28}
- Burst of 10 quick calls: {'succeeded': 8, 'slowest_seconds': 75.0, 'errors': ['CallTimeout: no answer within 75s', 'CallTimeout: no answer within 75s']}

| Call | OK | Seconds | Rows | Notes |
|---|---|---|---|---|
| market_status | yes | 3.27 |  | {"isOpen": "CLOSE", "asOf": "2026-12-23T15:00:00", "id": 80} |
| nepse_index | yes | 1.09 | 4 |  |
| sub_indices | yes | 1.05 | 13 |  |
| market_summary | yes | 1.64 | 6 |  |
| company_list | yes | 1.31 | 653 |  |
| security_list | yes | 1.04 | 572 |  |
| price_volume_today | yes | 1.05 | 280 |  |
| live_market | yes | 1.59 | 358 |  |
| top_gainers | yes | 1.64 | 140 |  |
| index_intraday_graph | yes | 2.09 | 241 |  |
| history_NABIL | yes | 2.09 |  | 2025-12-23 to 2026-12-23; paging {'totalElements': 230, 'totalPages': 1, 'size': 500, 'number': 0, 'last': True} |
| history_ACLBSL | yes | 1.05 |  | 2025-12-23 to 2026-12-23; paging {'totalElements': 230, 'totalPages': 1, 'size': 500, 'number': 0, 'last': True} |
| intraday_ticks_NABIL | yes | 1.64 | 112 |  |
| company_details_NABIL | yes | 1.36 |  | {"securityDailyTradeDto": {"securityId": "131", "openPrice": 551.0, "highPrice": 555.0, "lowPrice": 550.0, "totalTradeQuantity": 38719, "totalTrades": 274, "las ...[truncated] |
| floorsheet_first_page | yes | 1.65 |  | paging {'totalElements': 42339, 'totalPages': 2117} |

## Open history dataset (Aabishkar2/nepse-data on GitHub)

- Last commit: 2026-12-23T19:22:32Z
- NABIL: 3565 daily rows, 2011-05-15 to 2026-12-23; last row {'published_date': '2026-12-23', 'open': '551.0', 'high': '555.0', 'low': '550.0', 'close': '555.0', 'per_change': '0.63', 'traded_quantity': '38719.0', 'traded_amount': '21432655.7', 'status': '1'}
- ACLBSL: 1419 daily rows, 2020-07-29 to 2026-12-23; last row {'published_date': '2026-12-23', 'open': '711.0', 'high': '711.0', 'low': '700.0', 'close': '700.0', 'per_change': '-1.41', 'traded_quantity': '1233.0', 'traded_amount': '866015.9', 'status': '-1'}

## Public sites

| Site | Page | Reachable | Status | Seconds | Needed browser UA | Block signals | Detail |
|---|---|---|---|---|---|---|---|
| Sharesansar | robots.txt | yes | 200 | 0.2 | no | none | User-agent: * Disallow:  |
| Sharesansar | today-share-price | yes | 200 | 1.39 | no | none | 359 rows; Search Watch Video As of : 2026-12-23 S.No Symbol Conf. Open High Low Close LTP Close - LTP Close - LTP % VWA; ACLBSL ['1', 'ACLBSL', '30.56', '711.00', '711.00', '700.00', '700.00', '700.00', '0.00', '0.00', '702.36', '1,233.00'] |
| Merolagani | robots.txt | yes | 200 | 1.17 | no | none | real rules file: NO |
| Merolagani | LatestMarket.aspx | yes | 200 | 5.79 | no | none | 403 rows; Losers Live Trading As of 2026/12/23 15:00:00 Go to your Watchlist &rarr; Symbol LTP % Change Open High Low Qt |
| NepseAlpha | robots.txt | yes | 200 | 0.41 | no | none |  |
| NepseAlpha | homepage | yes | 200 | 1.3 | no | none |  |
| yonepse | /data/market_status.json | yes | 404 | 0.12 | no | none |  items; last-modified None |
| yonepse | /data/nepse_data.json | yes | 200 | 0.11 | no | none | 380 items; last-modified Thu, 10 Dec 2026 02:58:29 GMT |
| yonepse | /data/upcoming_ipo.json | yes | 404 | 0.1 | no | none |  items; last-modified None |

Full detail: `reports/phase0/latest.json`.
