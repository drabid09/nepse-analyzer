# Phase 0 source probe

- Run at: 2026-12-07 21:43:33 UTC = 2026-12-08 03:28 NPT (Tuesday)
- Ran from: AS8075 Microsoft Corporation in Cheyenne, US (IP 74.159.123.183)
- Trigger: schedule

Every value below was returned by the source during this run.

## nepalstock.com (NEPSE website API)

- TLS certificate verifies with a standard client: **yes** 
- Homepage reachable: **yes**, status 200, 1.31s, block signals: none
- robots.txt is a real rules file: NO
- API without a token: status 401 (<html><head><title>Error</title></head><body>WARNING: UNAUTHORIZED ACCESS</body></html>)
- Library used TLS verification: yes
- Requests sent: 39, HTTP statuses: {'200': 32, '401': 6}
- Burst of 10 quick calls: {'succeeded': 10, 'slowest_seconds': 0.26, 'errors': []}

| Call | OK | Seconds | Rows | Notes |
|---|---|---|---|---|
| market_status | yes | 1.27 |  | {"isOpen": "CLOSE", "asOf": "2026-12-07T15:00:00", "id": 80} |
| nepse_index | yes | 0.26 | 4 |  |
| sub_indices | yes | 0.26 | 13 |  |
| market_summary | yes | 0.26 | 6 |  |
| company_list | yes | 0.52 | 653 |  |
| security_list | yes | 0.53 | 574 |  |
| price_volume_today | yes | 0.28 | 280 |  |
| live_market | yes | 0.25 | 0 |  |
| top_gainers | yes | 0.26 | 118 |  |
| index_intraday_graph | NO | 3.06 |  | Exhausted: more than 12 requests needed for one call |
| history_NABIL | yes | 0.77 |  | 2025-12-07 to 2026-12-04; paging {'totalElements': 229, 'totalPages': 1, 'size': 500, 'number': 0, 'last': True} |
| history_ACLBSL | yes | 0.27 |  | 2025-12-07 to 2026-12-04; paging {'totalElements': 229, 'totalPages': 1, 'size': 500, 'number': 0, 'last': True} |
| intraday_ticks_NABIL | yes | 0.26 | 0 |  |
| company_details_NABIL | yes | 0.25 | 0 |  |
| floorsheet_first_page | yes | 0.25 | 0 |  |

## Open history dataset (Aabishkar2/nepse-data on GitHub)

- Last commit: 2026-12-04T21:14:51Z
- NABIL: 3553 daily rows, 2011-05-15 to 2026-12-04; last row {'published_date': '2026-12-04', 'open': '556.0', 'high': '559.0', 'low': '549.0', 'close': '549.0', 'per_change': '-1.35', 'traded_quantity': '40921.0', 'traded_amount': '22588884.3', 'status': '-1'}
- ACLBSL: 1407 daily rows, 2020-07-29 to 2026-12-04; last row {'published_date': '2026-12-04', 'open': '741.0', 'high': '741.0', 'low': '706.0', 'close': '706.0', 'per_change': '-4.59', 'traded_quantity': '1357.0', 'traded_amount': '987955.0', 'status': '-1'}

## Public sites

| Site | Page | Reachable | Status | Seconds | Needed browser UA | Block signals | Detail |
|---|---|---|---|---|---|---|---|
| Sharesansar | robots.txt | yes | 200 | 0.23 | no | none | User-agent: * Disallow:  |
| Sharesansar | today-share-price | yes | 200 | 0.93 | no | none | 357 rows; Search Watch Video As of : 2026-12-07 S.No Symbol Conf. Open High Low Close LTP Close - LTP Close - LTP % VWA; ACLBSL ['1', 'ACLBSL', '39.94', '721.00', '735.00', '720.00', '734.00', '734.00', '0.00', '0.00', '725.67', '1,764.00'] |
| Merolagani | robots.txt | yes | 200 | 1.18 | no | none | real rules file: NO |
| Merolagani | LatestMarket.aspx | yes | 200 | 4.23 | no | none | 401 rows; Losers Live Trading As of 2026/12/07 15:00:00 Go to your Watchlist &rarr; Symbol LTP % Change Open High Low Qt |
| NepseAlpha | robots.txt | yes | 200 | 0.09 | no | none |  |
| NepseAlpha | homepage | yes | 200 | 1.24 | no | none |  |
| yonepse | /data/market_status.json | yes | 404 | 0.26 | no | none |  items; last-modified None |
| yonepse | /data/nepse_data.json | yes | 200 | 0.08 | no | none | 350 items; last-modified Tue, 10 Nov 2026 07:21:36 GMT |
| yonepse | /data/upcoming_ipo.json | yes | 404 | 0.13 | no | none |  items; last-modified None |

Full detail: `reports/phase0/latest.json`.
