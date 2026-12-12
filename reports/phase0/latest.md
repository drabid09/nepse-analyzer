# Phase 0 source probe

- Run at: 2026-12-12 01:24:37 UTC = 2026-12-12 07:09 NPT (Saturday)
- Ran from: AS8075 Microsoft Corporation in Dulles Town Center, US (IP 20.119.103.59)
- Trigger: schedule

Every value below was returned by the source during this run.

## nepalstock.com (NEPSE website API)

- TLS certificate verifies with a standard client: **yes** 
- Homepage reachable: **yes**, status 200, 1.51s, block signals: none
- robots.txt is a real rules file: NO
- API without a token: status 401 (<html><head><title>Error</title></head><body>WARNING: UNAUTHORIZED ACCESS</body></html>)
- Library used TLS verification: yes
- Requests sent: 28, HTTP statuses: {'200': 28}
- Burst of 10 quick calls: {'succeeded': 10, 'slowest_seconds': 0.25, 'errors': []}

| Call | OK | Seconds | Rows | Notes |
|---|---|---|---|---|
| market_status | yes | 1.75 |  | {"isOpen": "CLOSE", "asOf": "2026-12-11T15:00:00", "id": 80} |
| nepse_index | yes | 0.25 | 4 |  |
| sub_indices | yes | 0.26 | 13 |  |
| market_summary | yes | 0.25 | 6 |  |
| company_list | yes | 0.52 | 653 |  |
| security_list | yes | 0.51 | 574 |  |
| price_volume_today | yes | 0.28 | 280 |  |
| live_market | yes | 0.25 | 0 |  |
| top_gainers | yes | 0.26 | 122 |  |
| index_intraday_graph | yes | 0.51 | 609 |  |
| history_NABIL | yes | 0.76 |  | 2025-12-11 to 2026-12-10; paging {'totalElements': 229, 'totalPages': 1, 'size': 500, 'number': 0, 'last': True} |
| history_ACLBSL | yes | 0.26 |  | 2025-12-11 to 2026-12-10; paging {'totalElements': 229, 'totalPages': 1, 'size': 500, 'number': 0, 'last': True} |
| intraday_ticks_NABIL | yes | 0.59 | 89 |  |
| company_details_NABIL | yes | 0.28 |  | {"securityDailyTradeDto": {"securityId": "131", "openPrice": 555.0, "highPrice": 555.9, "lowPrice": 551.0, "totalTradeQuantity": 32927, "totalTrades": 216, "las ...[truncated] |
| floorsheet_first_page | yes | 0.28 |  | paging {'totalElements': 32096, 'totalPages': 1605} |

## Open history dataset (Aabishkar2/nepse-data on GitHub)

- Last commit: 2026-12-11T06:13:26Z
- NABIL: 3557 daily rows, 2011-05-15 to 2026-12-10; last row {'published_date': '2026-12-10', 'open': '552.5', 'high': '568.0', 'low': '550.0', 'close': '555.3', 'per_change': '0.51', 'traded_quantity': '41921.0', 'traded_amount': '23412869.7', 'status': '1'}
- ACLBSL: 1411 daily rows, 2020-07-29 to 2026-12-10; last row {'published_date': '2026-12-10', 'open': '710.0', 'high': '740.0', 'low': '710.0', 'close': '728.0', 'per_change': '1.11', 'traded_quantity': '754.0', 'traded_amount': '542106.0', 'status': '1'}

## Public sites

| Site | Page | Reachable | Status | Seconds | Needed browser UA | Block signals | Detail |
|---|---|---|---|---|---|---|---|
| Sharesansar | robots.txt | yes | 200 | 0.02 | no | none | User-agent: * Disallow:  |
| Sharesansar | today-share-price | yes | 200 | 0.85 | no | none | 361 rows; Search Watch Video As of : 2026-12-11 S.No Symbol Conf. Open High Low Close LTP Close - LTP Close - LTP % VWA; ACLBSL ['1', 'ACLBSL', '40.47', '739.70', '739.70', '714.00', '724.00', '724.00', '0.00', '0.00', '716.08', '1,533.00'] |
| Merolagani | robots.txt | yes | 200 | 0.96 | no | none | real rules file: NO |
| Merolagani | LatestMarket.aspx | yes | 200 | 4.19 | no | none | 405 rows; Losers Live Trading As of 2026/12/11 15:00:00 Go to your Watchlist &rarr; Symbol LTP % Change Open High Low Qt |
| NepseAlpha | robots.txt | yes | 200 | 0.04 | no | none |  |
| NepseAlpha | homepage | yes | 200 | 0.67 | no | none |  |
| yonepse | /data/market_status.json | yes | 404 | 0.05 | no | none |  items; last-modified None |
| yonepse | /data/nepse_data.json | yes | 200 | 0.02 | no | none | 380 items; last-modified Thu, 10 Dec 2026 02:58:30 GMT |
| yonepse | /data/upcoming_ipo.json | yes | 404 | 0.04 | no | none |  items; last-modified None |

Full detail: `reports/phase0/latest.json`.
