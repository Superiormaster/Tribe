def merge_promoted_feed_items(
    organic_items,
    promoted_items,
    interval=3,
):
    """
      Merge ordinary Superior Ads and Tribe Boost items into the feed.
      
      Rules:
      - Insert ordinary Superior Ads after every N organic posts.
      - Do not show ordinary Superior Ads if fewer than N organic
        posts exist.
      - Repeat Superior Ads from the beginning when exhausted.
      - Never duplicate Tribe Boost items.
      - Preserve organic ordering and promotion metadata.
      - Do not track impressions, reserve delivery, or deduct TRBC here.
    """
    organic = list(organic_items or [])
    promoted = list(promoted_items or [])
    
    if not promoted:
        return organic
    
    try:
        interval = max(1, int(interval))
    except (TypeError, ValueError, OverflowError):
        interval = 3
    
    superior_ads = []
    boost_items = []
    other_promoted = []
    
    for item in promoted:
        if not isinstance(item, dict):
            other_promoted.append(item)
            continue
    
        item_type = (
            item.get("type")
            or item.get("item_type")
            or item.get("campaign_type")
        )
    
        tracking_system = item.get("tracking_system")
    
        if (
            item_type == "superior_ad"
            or tracking_system == "superior_ads"
        ):
            superior_ads.append(item)
    
        elif (
            item.get("is_promoted")
            or item.get("promotion")
            or tracking_system == "tribe_boost"
        ):
            boost_items.append(item)
    
        else:
            other_promoted.append(item)
    
    # Ordinary Superior Ads are eligible only when the organic
    # feed contains at least one complete interval.
    eligible_ads = (
        superior_ads if len(organic) >= interval else []
    )
    
    result = []
    ad_index = 0
    other_index = 0
    
    for index, item in enumerate(organic, start=1):
        result.append(item)
    
        if index % interval != 0:
            continue
    
        # Repeat ordinary Superior Ads cyclically.
        if eligible_ads:
            result.append(
                eligible_ads[ad_index % len(eligible_ads)]
            )
            ad_index += 1
    
        # Preserve the existing handling of other promoted items.
        if other_index < len(other_promoted):
            result.append(other_promoted[other_index])
            other_index += 1
    
    # Boost delivery items are appended only once. Their existing
    # reservations and accounting remain untouched.
    result.extend(boost_items)
    
    # Preserve remaining other promoted items without duplication.
    result.extend(other_promoted[other_index:])
    
    return result

def merge_promoted_reels(
    organic_reels,
    promoted_items,
    interval=3,
):
    """
      Merge ordinary Superior Ads and Tribe Boost items into Reels.
      
      Rules:
      - Insert ordinary Superior Ads after every N organic Reels.
      - Do not show ordinary Superior Ads if fewer than N organic
        Reels exist.
      - Repeat Superior Ads from the beginning when exhausted.
      - Never duplicate Tribe Boost items.
      - Preserve organic order, promotion metadata and reservations.
      - Do not perform tracking or TRBC accounting here.
    """
    organic = list(organic_reels or [])
    promoted = list(promoted_items or [])
    
    if not promoted:
        return organic
    
    try:
        interval = max(1, int(interval))
    except (TypeError, ValueError, OverflowError):
        interval = 3
    
    superior_ads = []
    boost_items = []
    other_promoted = []
    
    for item in promoted:
        if not isinstance(item, dict):
            other_promoted.append(item)
            continue
    
        item_type = (
            item.get("type")
            or item.get("item_type")
            or item.get("campaign_type")
        )
    
        tracking_system = item.get("tracking_system")
    
        if (
            item_type == "superior_ad"
            or tracking_system == "superior_ads"
        ):
            superior_ads.append(item)
    
        elif (
            item.get("is_promoted")
            or item.get("promotion")
            or tracking_system == "tribe_boost"
        ):
            boost_items.append(item)
    
        else:
            other_promoted.append(item)
    
    eligible_ads = (
        superior_ads if len(organic) >= interval else []
    )
    
    result = []
    ad_index = 0
    other_index = 0
    
    for index, reel in enumerate(organic, start=1):
        result.append(reel)
    
        if index % interval != 0:
            continue
    
        # Cycle back to the first Superior Ad after exhausting the list.
        if eligible_ads:
            result.append(
                eligible_ads[ad_index % len(eligible_ads)]
            )
            ad_index += 1
    
        if other_index < len(other_promoted):
            result.append(other_promoted[other_index])
            other_index += 1
    
    # Never repeat Boost items; preserve their existing delivery state.
    result.extend(boost_items)
    
    result.extend(other_promoted[other_index:])
    
    return result

def serialize_reels_with_promotions(reels, request, serializer):
    """
    Serialize organic reels, ordinary Superior Ads and Tribe Boost posts
    without mixing their tracking or accounting systems.
    """
    serialized_items = []

    organic_items = []
    organic_positions = []

    for item in reels:
        # Ordinary Superior Ads are already API-ready campaign dictionaries.
        if (
            isinstance(item, dict)
            and item.get("type") == "superior_ad"
        ):
            ad = item.get("data") or {}

            if not isinstance(ad, dict):
                continue

            campaign_id = (
                item.get("campaign_id")
                or ad.get("campaign_id")
                or ad.get("id")
            )

            if campaign_id is None:
                continue

            serialized_ad = dict(ad)
            serialized_ad.update({
                "type": "superior_ad",
                "item_type": "superior_ad",
                "campaign_id": campaign_id,
                "publisher": "tribe",
                "campaign_type": "advertising",
                "tracking_system": "superior_ads",
            })

            serialized_items.append(serialized_ad)
            continue

        # Boost wrappers contain a Django Post in "data".
        if (
            isinstance(item, dict)
            and item.get("is_promoted")
            and item.get("data") is not None
        ):
            post = item["data"]

            organic_positions.append({
                "position": len(serialized_items),
                "post_id": post.pk,
                "promotion": item.get("promotion"),
            })
            organic_items.append(post)
            serialized_items.append(None)
            continue

        # Normal organic reel.
        post = item.get("data") if isinstance(item, dict) else item

        if post is None:
            continue

        organic_items.append(post)
        organic_positions.append({
            "position": len(serialized_items),
            "post_id": post.pk,
            "promotion": None,
        })
        serialized_items.append(None)

    serialized_posts = list(
        serializer(
            organic_items,
            many=True,
            context={"request": request},
        ).data
    )

    for entry, serialized_post in zip(
        organic_positions,
        serialized_posts,
    ):
        if entry["promotion"]:
            serialized_post["is_promoted"] = True
            serialized_post["promotion"] = entry["promotion"]

        serialized_items[entry["position"]] = serialized_post

    # Defensive cleanup: never return internal None placeholders.
    return [
        item
        for item in serialized_items
        if item is not None
    ]