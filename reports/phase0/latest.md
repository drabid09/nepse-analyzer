# Phase 0 source probe

- Run at: 2026-12-02 05:41:21 UTC = 2026-12-02 11:26 NPT (Wednesday)
- Ran from: AS8075 Microsoft Corporation in Boydton, US (IP 172.210.151.25)
- Trigger: schedule

Every value below was returned by the source during this run.

## nepalstock.com (NEPSE website API)

- TLS certificate verifies with a standard client: **yes** 
- Homepage reachable: **yes**, status 200, 1.0s, block signals: none
- robots.txt is a real rules file: NO
- API without a token: status 401 (<html><head><title>Error</title></head><body>WARNING: UNAUTHORIZED ACCESS</body></html>)
- Library used TLS verification: yes
- Requests sent: 28, HTTP statuses: {'200': 28}
- Burst of 10 quick calls: {'succeeded': 10, 'slowest_seconds': 0.32, 'errors': []}

| Call | OK | Seconds | Rows | Notes |
|---|---|---|---|---|
| market_status | yes | 1.25 |  | {"isOpen": "OPEN", "asOf": "2026-12-02T11:24:59.520075", "id": 80} |
| nepse_index | yes | 0.25 | 4 |  |
| sub_indices | yes | 0.26 | 13 |  |
| market_summary | yes | 0.25 | 4 |  |
| company_list | yes | 0.51 | 653 |  |
| security_list | yes | 0.5 | 574 |  |
| price_volume_today | yes | 0.26 | 230 |  |
| live_market | yes | 0.51 | 261 |  |
| top_gainers | yes | 0.25 | 117 |  |
| index_intraday_graph | yes | 0.5 | 61 |  |
| history_NABIL | yes | 0.74 |  | 2025-12-02 to 2026-12-01; paging {'totalElements': 228, 'totalPages': 1, 'size': 500, 'number': 0, 'last': True} |
| history_ACLBSL | yes | 0.25 |  | 2025-12-02 to 2026-12-01; paging {'totalElements': 228, 'totalPages': 1, 'size': 500, 'number': 0, 'last': True} |
| intraday_ticks_NABIL | yes | 0.26 | 14 |  |
| company_details_NABIL | yes | 0.28 |  | {"securityDailyTradeDto": {"securityId": "131", "openPrice": 556.0, "highPrice": 560.0, "lowPrice": 555.0, "totalTradeQuantity": 2137, "totalTrades": 25, "lastT ...[truncated] |
| floorsheet_first_page | yes | 0.26 |  | paging {'totalElements': 3387, 'totalPages': 170} |

## Open history dataset (Aabishkar2/nepse-data on GitHub)

- Last commit: 2026-12-01T03:16:46Z
- NABIL: 3550 daily rows, 2011-05-15 to 2026-11-30; last row {'published_date': '2026-11-30', 'open': '564.0', 'high': '564.0', 'low': '556.0', 'close': '557.5', 'per_change': '0.09', 'traded_quantity': '80849.0', 'traded_amount': '45208922.5', 'status': '-1'}
- ACLBSL: 1404 daily rows, 2020-07-29 to 2026-11-30; last row {'published_date': '2026-11-30', 'open': '721.0', 'high': '734.0', 'low': '700.0', 'close': '721.0', 'per_change': '-2.44', 'traded_quantity': '7411.0', 'traded_amount': '5251401.4', 'status': '0'}

## Public sites

| Site | Page | Reachable | Status | Seconds | Needed browser UA | Block signals | Detail |
|---|---|---|---|---|---|---|---|
| Sharesansar | robots.txt | yes | 200 | 0.04 | no | none | User-agent: * Disallow:  |
| Sharesansar | today-share-price | yes | 200 | 1.35 | no | none | 351 rows; Search Watch Video As of : 2026-12-01 S.No Symbol Conf. Open High Low Close LTP Close - LTP Close - LTP % VWA; ACLBSL ['1', 'ACLBSL', '34.23', '721.00', '741.00', '701.10', '721.00', '721.00', '0.00', '0.00', '717.79', '1,125.00'] |
| Merolagani | robots.txt | yes | 200 | 1.02 | no | none | real rules file: NO |
| Merolagani | LatestMarket.aspx | yes | 200 | 3.6 | no | none | 306 rows; Losers Live Trading As of 2026/12/02 11:24:00 Go to your Watchlist &rarr; Symbol LTP % Change Open High Low Qt |
| NepseAlpha | robots.txt | yes | 200 | 0.04 | no | none |  |
| NepseAlpha | homepage | yes | 200 | 0.64 | no | none |  |
| yonepse | /data/market_status.json | yes | 404 | 0.09 | no | none |  items; last-modified None |
| yonepse | /data/nepse_data.json | yes | 200 | 0.03 | no | none | 350 items; last-modified Tue, 10 Nov 2026 07:21:36 GMT |
| yonepse | /data/upcoming_ipo.json | yes | 404 | 0.08 | no | none |  items; last-modified None |

Full detail: `reports/phase0/latest.json`.
