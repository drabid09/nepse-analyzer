# Phase 0 source probe

- Run at: 2026-12-23 15:41:49 UTC = 2026-12-23 21:26 NPT (Wednesday)
- Ran from: AS16509 Amazon.com, Inc. in Boardman, US (IP 3.42.157.138)
- Trigger: schedule

Every value below was returned by the source during this run.

## nepalstock.com (NEPSE website API)

- TLS certificate verifies with a standard client: **yes** 
- Homepage reachable: **yes**, status 200, 1.1s, block signals: none
- robots.txt is a real rules file: NO
- API without a token: status 401 (<html><head><title>Error</title></head><body>WARNING: UNAUTHORIZED ACCESS</body></html>)
- Library used TLS verification: yes
- Requests sent: 29, HTTP statuses: {'200': 29}
- Burst of 10 quick calls: {'succeeded': 10, 'slowest_seconds': 2.14, 'errors': []}

| Call | OK | Seconds | Rows | Notes |
|---|---|---|---|---|
| market_status | yes | 2.11 |  | {"isOpen": "CLOSE", "asOf": "2026-12-23T15:00:00", "id": 80} |
| nepse_index | yes | 1.06 | 4 |  |
| sub_indices | yes | 1.09 | 13 |  |
| market_summary | yes | 1.06 | 6 |  |
| company_list | yes | 1.33 | 653 |  |
| security_list | yes | 1.04 | 572 |  |
| price_volume_today | yes | 1.09 | 280 |  |
| live_market | yes | 1.04 | 0 |  |
| top_gainers | yes | 1.1 | 140 |  |
| index_intraday_graph | yes | 2.13 | 610 |  |
| history_NABIL | yes | 2.11 |  | 2025-12-23 to 2026-12-22; paging {'totalElements': 229, 'totalPages': 1, 'size': 500, 'number': 0, 'last': True} |
| history_ACLBSL | yes | 1.07 |  | 2025-12-23 to 2026-12-22; paging {'totalElements': 229, 'totalPages': 1, 'size': 500, 'number': 0, 'last': True} |
| intraday_ticks_NABIL | yes | 1.09 | 112 |  |
| company_details_NABIL | yes | 1.05 |  | {"securityDailyTradeDto": {"securityId": "131", "openPrice": 551.0, "highPrice": 555.0, "lowPrice": 550.0, "totalTradeQuantity": 38719, "totalTrades": 274, "las ...[truncated] |
| floorsheet_first_page | yes | 1.08 |  | paging {'totalElements': 42339, 'totalPages': 2117} |

## Open history dataset (Aabishkar2/nepse-data on GitHub)

- Last commit: 2026-12-22T19:41:39Z
- NABIL: 3564 daily rows, 2011-05-15 to 2026-12-22; last row {'published_date': '2026-12-22', 'open': '552.0', 'high': '553.0', 'low': '550.0', 'close': '551.5', 'per_change': '-0.09', 'traded_quantity': '27667.0', 'traded_amount': '15267352.1', 'status': '-1'}
- ACLBSL: 1418 daily rows, 2020-07-29 to 2026-12-22; last row {'published_date': '2026-12-22', 'open': '700.0', 'high': '710.0', 'low': '696.0', 'close': '710.0', 'per_change': '0.71', 'traded_quantity': '1115.0', 'traded_amount': '782108.0', 'status': '1'}

## Public sites

| Site | Page | Reachable | Status | Seconds | Needed browser UA | Block signals | Detail |
|---|---|---|---|---|---|---|---|
| Sharesansar | robots.txt | yes | 200 | 0.28 | no | none | User-agent: * Disallow:  |
| Sharesansar | today-share-price | yes | 200 | 1.48 | no | none | 359 rows; Search Watch Video As of : 2026-12-23 S.No Symbol Conf. Open High Low Close LTP Close - LTP Close - LTP % VWA; ACLBSL ['1', 'ACLBSL', '30.56', '711.00', '711.00', '700.00', '700.00', '700.00', '0.00', '0.00', '702.36', '1,233.00'] |
| Merolagani | robots.txt | yes | 200 | 1.2 | no | none | real rules file: NO |
| Merolagani | LatestMarket.aspx | yes | 200 | 6.26 | no | none | 403 rows; Losers Live Trading As of 2026/12/23 15:00:00 Go to your Watchlist &rarr; Symbol LTP % Change Open High Low Qt |
| NepseAlpha | robots.txt | yes | 200 | 0.05 | no | none |  |
| NepseAlpha | homepage | yes | 200 | 1.32 | no | none |  |
| yonepse | /data/market_status.json | yes | 404 | 0.1 | no | none |  items; last-modified None |
| yonepse | /data/nepse_data.json | yes | 200 | 0.03 | no | none | 380 items; last-modified Thu, 10 Dec 2026 02:58:30 GMT |
| yonepse | /data/upcoming_ipo.json | yes | 404 | 0.11 | no | none |  items; last-modified None |

Full detail: `reports/phase0/latest.json`.
