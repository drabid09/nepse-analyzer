# Phase 0 source probe

- Run at: 2026-12-14 23:13:58 UTC = 2026-12-15 04:58 NPT (Tuesday)
- Ran from: AS8075 Microsoft Corporation in Phoenix, US (IP 20.171.196.40)
- Trigger: schedule

Every value below was returned by the source during this run.

## nepalstock.com (NEPSE website API)

- TLS certificate verifies with a standard client: **yes** 
- Homepage reachable: **yes**, status 200, 1.66s, block signals: none
- robots.txt is a real rules file: NO
- API without a token: status 401 (<html><head><title>Error</title></head><body>WARNING: UNAUTHORIZED ACCESS</body></html>)
- Library used TLS verification: yes
- Requests sent: 39, HTTP statuses: {'200': 32, '401': 6}
- Burst of 10 quick calls: {'succeeded': 10, 'slowest_seconds': 1.67, 'errors': []}

| Call | OK | Seconds | Rows | Notes |
|---|---|---|---|---|
| market_status | yes | 3.3 |  | {"isOpen": "CLOSE", "asOf": "2026-12-14T15:00:00", "id": 80} |
| nepse_index | yes | 1.63 | 4 |  |
| sub_indices | yes | 1.69 | 13 |  |
| market_summary | yes | 1.67 | 6 |  |
| company_list | yes | 2.04 | 653 |  |
| security_list | yes | 1.59 | 574 |  |
| price_volume_today | yes | 1.69 | 280 |  |
| live_market | yes | 1.63 | 0 |  |
| top_gainers | yes | 1.63 | 93 |  |
| index_intraday_graph | NO | 18.58 |  | Exhausted: more than 12 requests needed for one call |
| history_NABIL | yes | 3.36 |  | 2025-12-14 to 2026-12-11; paging {'totalElements': 229, 'totalPages': 1, 'size': 500, 'number': 0, 'last': True} |
| history_ACLBSL | yes | 1.66 |  | 2025-12-14 to 2026-12-11; paging {'totalElements': 229, 'totalPages': 1, 'size': 500, 'number': 0, 'last': True} |
| intraday_ticks_NABIL | yes | 1.64 | 0 |  |
| company_details_NABIL | yes | 1.64 | 0 |  |
| floorsheet_first_page | yes | 1.66 | 0 |  |

## Open history dataset (Aabishkar2/nepse-data on GitHub)

- Last commit: 2026-12-12T06:11:53Z
- NABIL: 3558 daily rows, 2011-05-15 to 2026-12-11; last row {'published_date': '2026-12-11', 'open': '555.0', 'high': '555.9', 'low': '551.0', 'close': '554.0', 'per_change': '-0.23', 'traded_quantity': '32927.0', 'traded_amount': '18239949.0', 'status': '-1'}
- ACLBSL: 1412 daily rows, 2020-07-29 to 2026-12-11; last row {'published_date': '2026-12-11', 'open': '739.7', 'high': '739.7', 'low': '714.0', 'close': '724.0', 'per_change': '-0.55', 'traded_quantity': '1533.0', 'traded_amount': '1097744.3', 'status': '-1'}

## Public sites

| Site | Page | Reachable | Status | Seconds | Needed browser UA | Block signals | Detail |
|---|---|---|---|---|---|---|---|
| Sharesansar | robots.txt | yes | 200 | 0.23 | no | none | User-agent: * Disallow:  |
| Sharesansar | today-share-price | yes | 200 | 1.57 | no | none | 358 rows; Search Watch Video As of : 2026-12-14 S.No Symbol Conf. Open High Low Close LTP Close - LTP Close - LTP % VWA; ACLBSL ['1', 'ACLBSL', '30.56', '734.90', '734.90', '722.00', '728.60', '728.60', '0.00', '0.00', '726.72', '293.00'] |
| Merolagani | robots.txt | yes | 200 | 1.15 | no | none | real rules file: NO |
| Merolagani | LatestMarket.aspx | yes | 200 | 2.17 | no | none | 402 rows; Losers Live Trading As of 2026/12/14 15:00:00 Go to your Watchlist &rarr; Symbol LTP % Change Open High Low Qt |
| NepseAlpha | robots.txt | yes | 200 | 0.06 | no | none |  |
| NepseAlpha | homepage | yes | 200 | 1.24 | no | none |  |
| yonepse | /data/market_status.json | yes | 404 | 0.3 | no | none |  items; last-modified None |
| yonepse | /data/nepse_data.json | yes | 200 | 0.26 | no | none | 380 items; last-modified Thu, 10 Dec 2026 02:58:30 GMT |
| yonepse | /data/upcoming_ipo.json | yes | 404 | 0.26 | no | none |  items; last-modified None |

Full detail: `reports/phase0/latest.json`.
