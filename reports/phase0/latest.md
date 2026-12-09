# Phase 0 source probe

- Run at: 2026-12-09 23:21:37 UTC = 2026-12-10 05:06 NPT (Thursday)
- Ran from: AS8075 Microsoft Corporation in Dulles Town Center, US (IP 57.151.88.20)
- Trigger: schedule

Every value below was returned by the source during this run.

## nepalstock.com (NEPSE website API)

- TLS certificate verifies with a standard client: **yes** 
- Homepage reachable: **yes**, status 200, 1.54s, block signals: none
- robots.txt is a real rules file: NO
- API without a token: status 401 (<html><head><title>Error</title></head><body>WARNING: UNAUTHORIZED ACCESS</body></html>)
- Library used TLS verification: yes
- Requests sent: 39, HTTP statuses: {'200': 32, '401': 6}
- Burst of 10 quick calls: {'succeeded': 10, 'slowest_seconds': 0.26, 'errors': []}

| Call | OK | Seconds | Rows | Notes |
|---|---|---|---|---|
| market_status | yes | 1.76 |  | {"isOpen": "CLOSE", "asOf": "2026-12-09T15:00:00", "id": 80} |
| nepse_index | yes | 0.26 | 4 |  |
| sub_indices | yes | 0.26 | 13 |  |
| market_summary | yes | 0.26 | 6 |  |
| company_list | yes | 0.54 | 653 |  |
| security_list | yes | 0.52 | 574 |  |
| price_volume_today | yes | 0.29 | 278 |  |
| live_market | yes | 0.26 | 0 |  |
| top_gainers | yes | 0.27 | 165 |  |
| index_intraday_graph | NO | 3.14 |  | Exhausted: more than 12 requests needed for one call |
| history_NABIL | yes | 0.8 |  | 2025-12-09 to 2026-12-08; paging {'totalElements': 229, 'totalPages': 1, 'size': 500, 'number': 0, 'last': True} |
| history_ACLBSL | yes | 0.27 |  | 2025-12-09 to 2026-12-08; paging {'totalElements': 229, 'totalPages': 1, 'size': 500, 'number': 0, 'last': True} |
| intraday_ticks_NABIL | yes | 0.26 | 0 |  |
| company_details_NABIL | yes | 0.26 | 0 |  |
| floorsheet_first_page | yes | 0.26 | 0 |  |

## Open history dataset (Aabishkar2/nepse-data on GitHub)

- Last commit: 2026-12-08T23:49:24Z
- NABIL: 3555 daily rows, 2011-05-15 to 2026-12-08; last row {'published_date': '2026-12-08', 'open': '523.0', 'high': '565.0', 'low': '523.0', 'close': '551.0', 'per_change': '0.2', 'traded_quantity': '36278.0', 'traded_amount': '19994698.7', 'status': '1'}
- ACLBSL: 1409 daily rows, 2020-07-29 to 2026-12-08; last row {'published_date': '2026-12-08', 'open': '736.0', 'high': '744.0', 'low': '720.0', 'close': '730.0', 'per_change': '-0.54', 'traded_quantity': '2112.0', 'traded_amount': '1545918.0', 'status': '-1'}

## Public sites

| Site | Page | Reachable | Status | Seconds | Needed browser UA | Block signals | Detail |
|---|---|---|---|---|---|---|---|
| Sharesansar | robots.txt | yes | 200 | 0.04 | no | none | User-agent: * Disallow:  |
| Sharesansar | today-share-price | yes | 200 | 1.72 | no | none | 367 rows; Search Watch Video As of : 2026-12-09 S.No Symbol Conf. Open High Low Close LTP Close - LTP Close - LTP % VWA; ACLBSL ['1', 'ACLBSL', '35.62', '735.00', '735.00', '720.00', '720.00', '720.00', '0.00', '0.00', '722.63', '1,374.00'] |
| Merolagani | robots.txt | yes | 200 | 0.96 | no | none | real rules file: NO |
| Merolagani | LatestMarket.aspx | yes | 200 | 2.43 | no | none | 411 rows; Losers Live Trading As of 2026/12/09 15:00:00 Go to your Watchlist &rarr; Symbol LTP % Change Open High Low Qt |
| NepseAlpha | robots.txt | yes | 200 | 0.05 | no | none |  |
| NepseAlpha | homepage | yes | 200 | 1.28 | no | none |  |
| yonepse | /data/market_status.json | yes | 404 | 0.06 | no | none |  items; last-modified None |
| yonepse | /data/nepse_data.json | yes | 200 | 0.02 | no | none | 350 items; last-modified Tue, 10 Nov 2026 07:21:36 GMT |
| yonepse | /data/upcoming_ipo.json | yes | 404 | 0.05 | no | none |  items; last-modified None |

Full detail: `reports/phase0/latest.json`.
