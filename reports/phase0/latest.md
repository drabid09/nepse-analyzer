# Phase 0 source probe

- Run at: 2026-11-30 21:14:17 UTC = 2026-12-01 02:59 NPT (Tuesday)
- Ran from: AS8075 Microsoft Corporation in Boydton, US (IP 172.175.68.232)
- Trigger: schedule

Every value below was returned by the source during this run.

## nepalstock.com (NEPSE website API)

- TLS certificate verifies with a standard client: **yes** 
- Homepage reachable: **yes**, status 200, 1.48s, block signals: none
- robots.txt is a real rules file: NO
- API without a token: status 401 (<html><head><title>Error</title></head><body>WARNING: UNAUTHORIZED ACCESS</body></html>)
- Library used TLS verification: yes
- Requests sent: 39, HTTP statuses: {'200': 32, '401': 6}
- Burst of 10 quick calls: {'succeeded': 10, 'slowest_seconds': 0.24, 'errors': []}

| Call | OK | Seconds | Rows | Notes |
|---|---|---|---|---|
| market_status | yes | 1.18 |  | {"isOpen": "CLOSE", "asOf": "2026-11-30T15:00:00", "id": 80} |
| nepse_index | yes | 0.24 | 4 |  |
| sub_indices | yes | 0.24 | 13 |  |
| market_summary | yes | 0.24 | 6 |  |
| company_list | yes | 0.49 | 652 |  |
| security_list | yes | 0.48 | 573 |  |
| price_volume_today | yes | 0.25 | 279 |  |
| live_market | yes | 0.24 | 0 |  |
| top_gainers | yes | 0.24 | 92 |  |
| index_intraday_graph | NO | 2.84 |  | Exhausted: more than 12 requests needed for one call |
| history_NABIL | yes | 0.72 |  | 2025-11-30 to 2026-11-27; paging {'totalElements': 228, 'totalPages': 1, 'size': 500, 'number': 0, 'last': True} |
| history_ACLBSL | yes | 0.24 |  | 2025-11-30 to 2026-11-27; paging {'totalElements': 228, 'totalPages': 1, 'size': 500, 'number': 0, 'last': True} |
| intraday_ticks_NABIL | yes | 0.24 | 0 |  |
| company_details_NABIL | yes | 0.24 | 0 |  |
| floorsheet_first_page | yes | 0.24 | 0 |  |

## Open history dataset (Aabishkar2/nepse-data on GitHub)

- Last commit: 2026-11-27T21:41:39Z
- NABIL: 3549 daily rows, 2011-05-15 to 2026-11-27; last row {'published_date': '2026-11-27', 'open': '535.0', 'high': '562.0', 'low': '535.0', 'close': '557.0', 'per_change': '-0.36', 'traded_quantity': '47616.0', 'traded_amount': '26501345.5', 'status': '1'}
- ACLBSL: 1403 daily rows, 2020-07-29 to 2026-11-27; last row {'published_date': '2026-11-27', 'open': '740.0', 'high': '744.0', 'low': '725.1', 'close': '739.0', 'per_change': '-0.14', 'traded_quantity': '757.0', 'traded_amount': '553645.0', 'status': '-1'}

## Public sites

| Site | Page | Reachable | Status | Seconds | Needed browser UA | Block signals | Detail |
|---|---|---|---|---|---|---|---|
| Sharesansar | robots.txt | yes | 200 | 0.09 | no | none | User-agent: * Disallow:  |
| Sharesansar | today-share-price | yes | 200 | 0.76 | no | none | 359 rows; Search Watch Video As of : 2026-11-30 S.No Symbol Conf. Open High Low Close LTP Close - LTP Close - LTP % VWA; ACLBSL ['1', 'ACLBSL', '37.03', '721.00', '734.00', '700.00', '721.00', '721.00', '0.00', '0.00', '708.60', '7,411.00'] |
| Merolagani | robots.txt | yes | 200 | 0.97 | no | none | real rules file: NO |
| Merolagani | LatestMarket.aspx | yes | 200 | 3.99 | no | none | 403 rows; Losers Live Trading As of 2026/11/30 15:00:00 Go to your Watchlist &rarr; Symbol LTP % Change Open High Low Qt |
| NepseAlpha | robots.txt | yes | 200 | 0.17 | no | none |  |
| NepseAlpha | homepage | yes | 200 | 1.22 | no | none |  |
| yonepse | /data/market_status.json | yes | 404 | 0.09 | no | none |  items; last-modified None |
| yonepse | /data/nepse_data.json | yes | 200 | 0.04 | no | none | 350 items; last-modified Tue, 10 Nov 2026 07:21:36 GMT |
| yonepse | /data/upcoming_ipo.json | yes | 404 | 0.06 | no | none |  items; last-modified None |

Full detail: `reports/phase0/latest.json`.
