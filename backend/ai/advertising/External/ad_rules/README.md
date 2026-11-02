# Tribe / Superior Ads rules package

## Package layout

- `__init__.py` — stable public imports.
- `config.py` — platform order, CPM configuration and payload switches.
- `normalization.py` — safe decimal, currency and identifier helpers.
- `allocation.py` — cross-platform and per-placement budget allocation.
- `pacing.py` — campaign duration, daily budget and daily impression cap.
- `delivery.py` — CPM-based impression and reach estimates.

## Core behavior

1. Read the campaign budget.
2. Read the complete advertiser-selected placement list across both platforms.
3. Calculate each platform's selected fixed-price total.
4. Split the campaign budget between platforms proportionally to those totals.
5. Split each platform's allocation between its selected placements proportionally to their fixed prices.
6. Return only the relevant platform's placements to that publisher's serving code, without transferring the other platform's budget.
7. Divide each platform's budget by the inclusive campaign duration to get a daily budget.
8. If a valid placement CPM is configured, convert daily budget into an estimated daily impression limit.
9. Stop serving that placement for the day after tracked impressions reach its daily cap.

## Required central API payload contract

The current response must make it unambiguous which placements the advertiser selected. Prefer adding:

```json
{
  "selected_targets": [
    {
      "platform": "superior-news",
      "placement": "homepage_banner",
      "placement_price": 150000,
      "currency": "NGN"
    },
    {
      "platform": "tribe",
      "placement": "in_feed",
      "placement_price": 80000,
      "currency": "NGN"
    }
  ]
}
```

`selected_targets` must contain all advertiser-selected placements across both platforms. It is different from `targets`, which may remain scoped to the publisher and placement currently being served.

Do not populate `selected_targets` from a general placement catalog. If the central API only returns the current placement in `targets`, Tribe cannot correctly calculate the cross-platform budget split.

For compatibility, `allocation.py` accepts `targets` only when the payload includes `"targets_scope": "all_selected"`. It can optionally read `pricing.targets` when `PRICING_TARGETS_ARE_SELECTED = True`, but enable that only after confirming those entries are selected placements rather than a general catalog.

## CPM and fixed prices are different

A fixed placement price (for example ₦80,000) does not tell the system how many impressions to deliver. Configure a CPM per placement in `config.py` only after deciding the actual rate and definition.

The daily impression limit is a planned cap. The serving layer must read tracked daily impressions and enforce the cap safely. For concurrent requests, central tracking/serving should enforce the limit atomically to avoid overserving.

## Important implementation notes

- Do not use the campaign's full budget as Tribe's budget.
- Do not infer advertiser payment from `budget`.
- Do not allow a campaign before its start date or after its end date.
- Do not serve after the daily impression cap is reached.
- Actual impressions and clicks must be recorded by tracking.
- This package plans allocation; it does not itself filter audience, approve campaigns, activate placements or record tracking events.
