from django.utils import timezone
from django.utils.dateparse import parse_datetime

from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from sports.models import Match
from sports.serializers import MatchListSerializer
from sports.services.cache import SportsCache
from datetime import timedelta
from sports.tasks import sync_requested_fixtures
from sports.pagination import FixturesPagination


class FixturesView(APIView):

    LIVE_STATUSES = {
        "1h",
        "ht",
        "2h",
        "et",
        "bt",
        "p",
        "live",
        "in_play",
        "inplay",
        "playing",
        "first_half",
        "half_time",
        "halftime",
        "second_half",
        "extra_time",
        "break",
        "penalty",
    }
    
    FINISHED_STATUSES = {
        "ft",
        "aet",
        "pen",
        "finished",
        "full_time",
        "fulltime",
        "match_finished",
        "completed",
        "awarded",
        "walkover",
    }
    
    UNAVAILABLE_STATUSES = {
        "pst",
        "postp",
        "postponed",
        "susp",
        "suspended",
        "canc",
        "cancelled",
        "canceled",
        "abd",
        "abandoned",
    }

    def paginated_response(
        self,
        request,
        results,
        date,
        cached=False,
        syncing=False,
        fallback=False,
        extra=None,
    ):
        paginator = FixturesPagination()
    
        page = paginator.paginate_queryset(
            results,
            request,
            view=self,
        )
    
        response = paginator.get_paginated_response(page)
    
        response.data.update({
            "date": date,
            "cached": cached,
            "syncing": syncing,
            "fallback": fallback,
        })
    
        if extra:
            response.data.update(extra)
    
        return response

    def get_match_classification(self, match):
        """
        Classify a match with strict status precedence:
    
        unavailable > finished > live > upcoming
        """
    
        statuses = {
            str(match.get(field) or "")
            .strip()
            .lower()
            .replace("-", "_")
            .replace(" ", "_")
            for field in (
                "status",
                "status_short",
                "status_long",
            )
        }
    
        # 1. Unavailable matches must never enter
        # upcoming, live or results.
        if (
            match.get("is_postponed") is True
            or bool(statuses & self.UNAVAILABLE_STATUSES)
        ):
            return "unavailable"
    
        # 2. Finished matches take precedence over live.
        if (
            match.get("is_finished") is True
            or bool(statuses & self.FINISHED_STATUSES)
        ):
            return "finished"
    
        # 3. Live matches must never enter upcoming.
        if (
            match.get("is_live") is True
            or bool(statuses & self.LIVE_STATUSES)
        ):
            return "live"
    
        return "upcoming"
  
    def filter_matches(self, matches, match_status):
        """
        Strictly filter fixtures before pagination.
        """
    
        now = timezone.now()
        filtered = []
    
        for match in matches:
    
            classification = self.get_match_classification(
                match
            )
    
            # Never return postponed, suspended,
            # cancelled or abandoned matches.
            if classification == "unavailable":
                continue
    
            if match_status in (None, "", "all"):
                filtered.append(match)
                continue
    
            if match_status == "live":
                if classification == "live":
                    filtered.append(match)
    
                continue
    
            if match_status == "finished":
                if classification == "finished":
                    filtered.append(match)
    
                continue
    
            if match_status == "upcoming":
    
                if classification != "upcoming":
                    continue
    
                kickoff_at = parse_datetime(
                    match.get("kickoff_at") or ""
                )
    
                if not kickoff_at:
                    continue
    
                if timezone.is_naive(kickoff_at):
                    kickoff_at = timezone.make_aware(
                        kickoff_at
                    )
    
                # A match that has already kicked off
                # cannot be an upcoming match.
                if kickoff_at <= now:
                    continue
    
                filtered.append(match)
    
        return filtered

    def get_tomorrow_fallback(self, competition_id=None):
      tomorrow = timezone.localdate() + timedelta(days=1)
      tomorrow_date = str(tomorrow)
  
      # Check tomorrow's cache first.
      cached = SportsCache.get_fixtures(
          date=tomorrow_date,
          competition_id=competition_id,
      )
  
      if cached is not None:
          return {
              "date": tomorrow_date,
              "results": cached,
              "cached": True,
              "syncing": False,
          }
  
      # Check tomorrow's database records.
      queryset = (
          Match.objects
          .filter(kickoff_at__date=tomorrow)
          .select_related(
              "home_team",
              "away_team",
              "competition",
              "season",
          )
          .order_by("kickoff_at")
      )
  
      if competition_id:
          queryset = queryset.filter(
              competition__provider_id=competition_id
          )
  
      data = list(
          MatchListSerializer(queryset, many=True).data
      )
  
      if data:
          SportsCache.set_fixtures(
              data,
              date=tomorrow_date,
              competition_id=competition_id,
          )
  
          return {
              "date": tomorrow_date,
              "results": data,
              "cached": False,
              "syncing": False,
          }
  
      # Tomorrow's fixtures are not yet in the database.
      lock_acquired = SportsCache.acquire_fixtures_sync_lock(
          date=tomorrow_date,
          competition_id=competition_id,
          timeout=120,
      )
  
      if lock_acquired:
          sync_requested_fixtures.delay(
              tomorrow_date,
              competition_id,
          )
  
      return {
          "date": tomorrow_date,
          "results": [],
          "cached": False,
          "syncing": True,
      }

    def get(self, request):

        date = request.query_params.get("date")

        match_status = request.query_params.get(
            "status",
            "all",
        )

        competition_id = request.query_params.get(
            "competition"
        )

        allowed_statuses = {
            "all",
            "upcoming",
            "live",
            "finished",
        }

        if match_status not in allowed_statuses:
            return Response(
                {"detail": "Invalid match status."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not date:
            date = str(timezone.localdate())

        if competition_id:

            if not competition_id.isdigit():
                return Response(
                    {"detail": "Invalid competition."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            competition_id = int(competition_id)

        # ------------------------------------------------
        # ALL UPCOMING POPULAR COMPETITION MATCHES
        # ------------------------------------------------

        if match_status == "upcoming" and not request.query_params.get("date"):

            now = timezone.now()

            queryset = (
                Match.objects
                .filter(
                    kickoff_at__gte=now,
                    competition__is_popular=True,
                )
                .select_related(
                    "home_team",
                    "away_team",
                    "competition",
                    "season",
                )
                .order_by("kickoff_at")
            )

            if competition_id:
                queryset = queryset.filter(
                    competition__provider_id=competition_id
                )

            data = list(
                MatchListSerializer(
                    queryset,
                    many=True,
                ).data
            )

            results = self.filter_matches(
                data,
                "upcoming",
            )

            return self.paginated_response(
                request=request,
                results=results,
                date="upcoming",
                cached=False,
                syncing=False,
                fallback=False,
            )

        # ------------------------------------------------
        # CACHE: ALWAYS STORE ALL MATCHES FOR THE DATE
        # ------------------------------------------------

        cached = SportsCache.get_fixtures(
            date=date,
            competition_id=competition_id,
        )

        if cached is not None:

          results = self.filter_matches(
              cached,
              match_status,
          )
      
          # Automatically use tomorrow when today's fixtures
          # are exhausted on the main page.
          if (
              not request.query_params.get("date")
              and date == str(timezone.localdate())
              and match_status == "all"
              and cached
              and not self.filter_matches(cached, "upcoming")
              and not self.filter_matches(cached, "live")
          ):
              fallback = self.get_tomorrow_fallback(
                  competition_id
              )
      
              return self.paginated_response(
                  request=request,
                  results=fallback["results"],
                  date=fallback["date"],
                  cached=fallback["cached"],
                  syncing=fallback["syncing"],
                  fallback=True,
                  extra={
                      "requested_date": date,
                  },
              )
      
          return self.paginated_response(
              request=request,
              results=results,
              date=date,
              cached=True,
              syncing=False,
              fallback=False,
          )

        # ------------------------------------------------
        # DATABASE
        # ------------------------------------------------

        queryset = (
            Match.objects
            .filter(
                kickoff_at__date=date
            )
            .select_related(
                "home_team",
                "away_team",
                "competition",
                "season",
            )
            .order_by("kickoff_at")
        )

        if competition_id:

            queryset = queryset.filter(
                competition__provider_id=competition_id
            )

        # Important: do not apply the status filter here.
        # We want the cache to contain all matches.
        data = MatchListSerializer(
            queryset,
            many=True,
        ).data

        data = list(data)

        # ------------------------------------------------
        # DATABASE HAS MATCHES
        # ------------------------------------------------

        if data:

            SportsCache.set_fixtures(
                data,
                date=date,
                competition_id=competition_id,
            )
        
            results = self.filter_matches(
                data,
                match_status,
            )
        
            if (
                not request.query_params.get("date")
                and date == str(timezone.localdate())
                and match_status == "all"
                and not self.filter_matches(data, "upcoming")
                and not self.filter_matches(data, "live")
            ):
                fallback = self.get_tomorrow_fallback(
                    competition_id
                )
        
                return self.paginated_response(
                    request=request,
                    results=fallback["results"],
                    date=fallback["date"],
                    cached=fallback["cached"],
                    syncing=fallback["syncing"],
                    fallback=True,
                    extra={
                        "requested_date": date,
                    },
                )
        
            return self.paginated_response(
                request=request,
                results=results,
                date=date,
                cached=False,
                syncing=False,
                fallback=False,
            )

        # ------------------------------------------------
        # DATABASE EMPTY
        # ------------------------------------------------

        lock_acquired = (
            SportsCache.acquire_fixtures_sync_lock(
                date=date,
                competition_id=competition_id,
                timeout=120,
            )
        )

        if lock_acquired:

            sync_requested_fixtures.delay(
                date,
                competition_id,
            )

        return self.paginated_response(
            request=request,
            results=[],
            date=date,
            cached=False,
            syncing=True,
            fallback=False,
        )