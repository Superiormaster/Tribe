from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.pagination import PageNumberPagination
from challenges.services.utils import serialize_decimal

from challenges.services.football.config import (
    get_public_football_rules,
)
from challenges.services.utils import serialize_decimal
from challenges.serializers.football import (
    FootballChallengePreviewSerializer,
    FootballChallengeCreateSerializer,
    SubmitFootballPredictionSerializer,
)
from challenges.services.football.service import (
    FootballChallengeError,
    FootballChallengeService,
)
from challenges.models import (
    Challenge,
    ChallengeEntry,
    FootballPredictionAnswer,
)

class FootballMatchPagination(PageNumberPagination):
    page_size = 10
    page_size_query_param = None
    max_page_size = 10

    def get_paginated_response(self, data):
        return Response({
            "count": self.page.paginator.count,
            "next": self.get_next_link(),
            "previous": self.get_previous_link(),
            "currency": "TRBC",
            "matches": data,
        })

class FootballBetPagination(PageNumberPagination):
    page_size = 10
    page_size_query_param = None
    max_page_size = 10

    def get_paginated_response(self, data):
        return Response({
            "count": self.page.paginator.count,
            "next": self.get_next_link(),
            "previous": self.get_previous_link(),
            "currency": "TRBC",
            "bets": data,
        })

class FootballChallengeMatchesView(APIView):
    """
    Return football matches available for creating challenges.

    This reads PostgreSQL only.
    It never calls API-Football.

    Returns 10 matches per page.
    """

    permission_classes = [
        IsAuthenticated
    ]

    def get(self, request):

        competition_id = request.query_params.get(
            "competition_id"
        )

        fixture_date = request.query_params.get(
            "date"
        )

        if fixture_date:
            from datetime import date

            try:
                fixture_date = date.fromisoformat(
                    fixture_date
                )
            except ValueError:
                return Response(
                    {
                        "detail": (
                            "date must use YYYY-MM-DD format."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

        try:
            competition_id = (
                int(competition_id)
                if competition_id
                else None
            )
        except ValueError:
            return Response(
                {
                    "detail": (
                        "competition_id must be an integer."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        matches = (
            FootballChallengeService
            .get_available_matches(
                fixture_date=fixture_date,
                competition_id=competition_id,
            )
        )

        paginator = FootballMatchPagination()

        page = paginator.paginate_queryset(
            matches,
            request,
            view=self,
        )

        data = [
            FootballChallengeService
            .serialize_match(match)
            for match in page
        ]

        return paginator.get_paginated_response(data)

class FootballMyBetsView(APIView):
    """
    Return the authenticated user's football challenge history.

    This lists football challenges created by the current user.
    It is read-only and paginated.
    """

    permission_classes = [
        IsAuthenticated
    ]

    def get(self, request):

        challenges = (
            Challenge.objects
            .filter(
                created_by=request.user,
                challenge_type="football",
            )
            .prefetch_related(
                "football_predictions__match__home_team",
                "football_predictions__match__away_team",
                "football_predictions__match__competition",
            )
            .order_by(
                "-created_at"
            )
        )

        paginator = FootballBetPagination()

        page = paginator.paginate_queryset(
            challenges,
            request,
            view=self,
        )

        bets = []

        for challenge in page:

            prediction = (
                challenge
                .football_predictions
                .select_related(
                    "match__home_team",
                    "match__away_team",
                    "match__competition",
                )
                .first()
            )

            if prediction is None:
                continue

            match = prediction.match

            selection_types = (
                prediction.metadata.get(
                    "selection_types",
                    [],
                )
            )

            bets.append({
                "id": challenge.id,

                "challenge_id": challenge.id,

                "home_team": (
                    match.home_team.name
                ),

                "away_team": (
                    match.away_team.name
                ),

                "kickoff_at": (
                    match.kickoff_at.isoformat()
                ),

                "status": challenge.status,

                "match_status": match.status,

                "is_live": match.is_live,

                "is_finished": match.is_finished,

                "entry_fee": serialize_decimal(challenge.entry_fee),

                "maximum_points": str(
                    prediction.metadata.get(
                        "maximum_points",
                        "0",
                    )
                ),

                "predictions": [],
            })

        return paginator.get_paginated_response(
            bets
        )

class FootballChallengeMatchOptionsView(APIView):
    """
    Return prediction options for one football match.
    """

    permission_classes = [
        IsAuthenticated
    ]

    def get(self, request, match_id):

        try:

            match = (
                FootballChallengeService
                .get_match(match_id)
            )

            FootballChallengeService\
                .validate_match_for_creation(match)

        except FootballChallengeError as exc:

            return Response(
                {
                    "detail": str(exc)
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        selections = (
            FootballChallengeService
            .get_available_selections(
                match=match
            )
        )

        return Response(
            {
                "currency": "TRBC",

                "match": (
                    FootballChallengeService
                    .serialize_match(match)
                ),

                "selections": selections,
            },
            status=status.HTTP_200_OK,
        )

class FootballChallengePreviewView(APIView):

    permission_classes = [
        IsAuthenticated
    ]

    def post(self, request):

        serializer = FootballChallengePreviewSerializer(
            data=request.data
        )

        serializer.is_valid(
            raise_exception=True
        )

        try:
            result = FootballChallengeService.preview(
                match_id=serializer.validated_data[
                    "match_id"
                ],

                selections=serializer.validated_data[
                    "selections"
                ],

                participation_mode=serializer.validated_data.get(
                    "participation_mode",
                    "free",
                ),

                entry_amount=serializer.validated_data.get(
                    "entry_amount"
                ),

                predicted_result=serializer.validated_data.get(
                    "predicted_result"
                ),

                predicted_home_score=serializer.validated_data.get(
                    "predicted_home_score"
                ),

                predicted_away_score=serializer.validated_data.get(
                    "predicted_away_score"
                ),

                predicted_total_goals=serializer.validated_data.get(
                    "predicted_total_goals"
                ),

                predicted_both_teams_score=serializer.validated_data.get(
                    "predicted_both_teams_score"
                ),
            )

        except FootballChallengeError as exc:
            return Response(
                {
                    "detail": str(exc)
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(
            result,
            status=status.HTTP_200_OK,
        )

class FootballMyBetDetailView(APIView):

    permission_classes = [
        IsAuthenticated
    ]

    def get(self, request, challenge_id):

        try:
            challenge = (
                FootballChallengeService
                .get_challenge(challenge_id)
            )

            prediction = (
                challenge
                .football_predictions
                .select_related(
                    "match__home_team",
                    "match__away_team",
                    "match__competition",
                    "match__season",
                )
                .first()
            )

            if prediction is None:
                raise FootballChallengeError(
                    "Football prediction not found."
                )

            # Keep challenge status synchronized
            challenge = (
                FootballChallengeService
                .sync_challenge_status(
                    challenge
                )
            )

            match = prediction.match

            # Find the authenticated user's entry
            entry = (
                ChallengeEntry.objects
                .filter(
                    challenge=challenge,
                    user=request.user,
                )
                .first()
            )

            answer = None

            if entry is not None:
                answer = (
                    FootballPredictionAnswer.objects
                    .filter(
                        entry=entry,
                        prediction=prediction,
                    )
                    .first()
                )

            user_result = None

            if answer is not None:
                user_result = (
                    FootballChallengeService
                    .serialize_user_prediction_result(
                        answer=answer,
                        match=match,
                    )
                )

            # Only expose the prize pool while the
            # challenge is active.
            prize_pool = None

            if challenge.status in {
                Challenge.STATUS_UPCOMING,
                Challenge.STATUS_LIVE,
            }:
                prize_pool = serialize_decimal(challenge.prize_pool),

            return Response(
                {
                    "challenge": {
                        "id": challenge.id,

                        "title": challenge.title,

                        "status": challenge.status,

                        "entry_fee": serialize_decimal(challenge.entry_fee),

                        "prize_pool": prize_pool,

                        "starts_at": (
                            challenge.starts_at.isoformat()
                            if challenge.starts_at
                            else None
                        ),

                        "ends_at": (
                            challenge.ends_at.isoformat()
                            if challenge.ends_at
                            else None
                        ),
                    },

                    "match": (
                        FootballChallengeService
                        .serialize_match(
                            match
                        )
                    ),

                    "prediction": {
                        "id": prediction.id,

                        "allow_result": (
                            prediction.allow_result
                        ),

                        "allow_exact_score": (
                            prediction.allow_exact_score
                        ),

                        "allow_both_teams_score": (
                            prediction.allow_both_teams_score
                        ),

                        "allow_total_goals": (
                            prediction.allow_total_goals
                        ),

                        "selection_types": (
                            prediction.metadata.get(
                                "selection_types",
                                [],
                            )
                        ),

                        "maximum_points": (
                            prediction.metadata.get(
                                "maximum_points",
                                "0",
                            )
                        ),
                    },

                    "user_prediction": user_result,
                },
                status=status.HTTP_200_OK,
            )

        except FootballChallengeError as exc:

            return Response(
                {
                    "detail": str(exc)
                },
                status=status.HTTP_404_NOT_FOUND,
            )
  
    def delete(self, request, challenge_id):
        try:
            result = (
                FootballChallengeService
                .delete_completed_challenge(
                    user=request.user,
                    challenge_id=challenge_id,
                )
            )

            return Response(
                result,
                status=status.HTTP_200_OK,
            )

        except FootballChallengeError as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_400_BAD_REQUEST,
            )

class CreateFootballChallengeView(APIView):

    permission_classes = [
        IsAuthenticated
    ]

    def post(self, request):

        serializer = (
            FootballChallengeCreateSerializer(
                data=request.data
            )
        )

        serializer.is_valid(
            raise_exception=True
        )

        try:

            challenge, prediction, entry, answer = (
                FootballChallengeService.create_challenge(
                    user=request.user,
            
                    title=serializer.validated_data["title"],
            
                    description=serializer.validated_data.get(
                        "description",
                        "",
                    ),
            
                    match_id=serializer.validated_data["match_id"],
            
                    selections=serializer.validated_data["selections"],
            
                    predicted_result=serializer.validated_data.get(
                        "predicted_result"
                    ),
            
                    predicted_home_score=serializer.validated_data.get(
                        "predicted_home_score"
                    ),
            
                    predicted_away_score=serializer.validated_data.get(
                        "predicted_away_score"
                    ),
            
                    predicted_total_goals=serializer.validated_data.get(
                        "predicted_total_goals"
                    ),
            
                    predicted_both_teams_score=serializer.validated_data.get(
                        "predicted_both_teams_score"
                    ),
            
                    max_participants=serializer.validated_data.get(
                        "max_participants"
                    ),
            
                    min_participants=serializer.validated_data.get(
                        "min_participants",
                        1,
                    ),
            
                    starts_at=serializer.validated_data.get(
                        "starts_at"
                    ),
            
                    ends_at=serializer.validated_data.get(
                        "ends_at"
                    ),
  
                    participation_mode=serializer.validated_data.get(
                        "participation_mode",
                        "free",
                    ),
  
                    entry_amount=serializer.validated_data.get(
                        "entry_amount",
                    ),
  
                    difficulty=serializer.validated_data.get(
                        "difficulty",
                        "medium",
                    ),
                )
            )

        except FootballChallengeError as exc:

            return Response(
                {
                    "detail": str(exc)
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(
            {
                "challenge": {
                    "id": challenge.id,
                    "title": challenge.title,
                    "challenge_type": challenge.challenge_type,
                    "status": challenge.status,
                    "entry_fee": serialize_decimal(challenge.entry_fee),
                    "participation_mode": challenge.metadata.get(
                        "participation_mode",
                        "free",
                    ),
                    "entry_amount": challenge.metadata.get(
                        "entry_amount",
                        "0",
                    ),
                    "prize_pool": str(
                        challenge.prize_pool
                    ),
                    "starts_at": (
                        challenge.starts_at.isoformat()
                    ),
                    "ends_at": (
                        challenge.ends_at.isoformat()
                    ),
                },
        
                "entry": {
                    "id": entry.id,
                    "status": entry.status,
                    "entry_fee": serialize_decimal(entry.entry_fee),
                },
        
                "user_prediction": {
                    "id": answer.id,
                    "selection_types": answer.metadata.get(
                        "selection_types",
                        [],
                    ),
                    "predicted_result": answer.predicted_result,
                    "predicted_home_score": answer.predicted_home_score,
                    "predicted_away_score": answer.predicted_away_score,
                    "predicted_total_goals": answer.metadata.get(
                        "predicted_total_goals"
                    ),
                    "predicted_both_teams_score": answer.metadata.get(
                        "predicted_both_teams_score"
                    ),
                },
        
                "prediction": {
                    "id": prediction.id,
                    "match_id": prediction.match_id,
                    "allow_result": prediction.allow_result,
                    "allow_exact_score": (
                        prediction.allow_exact_score
                    ),
                    "allow_both_teams_score": (
                        prediction.allow_both_teams_score
                    ),
                    "allow_total_goals": (
                        prediction.allow_total_goals
                    ),
                    "selection_types": (
                        prediction.metadata.get(
                            "selection_types",
                            [],
                        )
                    ),
                    "max_points": (
                        prediction.metadata.get(
                            "maximum_points",
                            "0",
                        )
                    ),
                },
            },
            status=status.HTTP_201_CREATED,
        )

class SubmitFootballPredictionView(APIView):

    permission_classes = [
        IsAuthenticated
    ]

    def post(self, request):

        serializer = (
            SubmitFootballPredictionSerializer(
                data=request.data
            )
        )

        serializer.is_valid(
            raise_exception=True
        )

        data = serializer.validated_data

        try:

            answer = FootballChallengeService.submit_prediction(
                  user=request.user,
              
                  challenge_id=data[
                      "challenge_id"
                  ],
              
                  predicted_result=data.get(
                      "predicted_result"
                  ),
              
                  predicted_home_score=data.get(
                      "predicted_home_score"
                  ),
              
                  predicted_away_score=data.get(
                      "predicted_away_score"
                  ),
              
                  predicted_total_goals=data.get(
                      "predicted_total_goals"
                  ),
              
                  predicted_both_teams_score=data.get(
                      "predicted_both_teams_score"
                  ),
              
                  metadata=data.get(
                      "metadata",
                      {},
                  ),
              )

        except FootballChallengeError as exc:

            return Response(
                {
                    "detail": str(exc)
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(
            {
                "id": answer.id,

                "challenge_id": (
                    answer.prediction.challenge_id
                ),

                "prediction_id": (
                    answer.prediction_id
                ),

                "predicted_result": (
                    answer.predicted_result
                ),

                "predicted_home_score": (
                    answer.predicted_home_score
                ),

                "predicted_away_score": (
                    answer.predicted_away_score
                ),

                "predicted_both_teams_score": (
                    answer.metadata.get(
                        "predicted_both_teams_score"
                    )
                ),

                "predicted_total_goals": (
                    answer.metadata.get(
                        "predicted_total_goals"
                    )
                ),

                "points_awarded": str(
                    answer.points_awarded
                ),

                "result_confirmed": (
                    answer.prediction.result_confirmed
                ),
            },
            status=status.HTTP_200_OK,
        )

class FootballChallengePredictionView(APIView):

    permission_classes = [
        IsAuthenticated
    ]

    def get(self, request, challenge_id):

        try:
            challenge = (
                FootballChallengeService
                .get_challenge(challenge_id)
            )

            prediction = (
                challenge
                .football_predictions
                .select_related(
                    "match__home_team",
                    "match__away_team",
                    "match__competition",
                    "match__season",
                )
                .first()
            )

            if prediction is None:
                raise FootballChallengeError(
                    "Football prediction not found."
                )

            # Keep challenge status synchronized
            challenge = (
                FootballChallengeService
                .sync_challenge_status(
                    challenge
                )
            )

            match = prediction.match

            # Find the authenticated user's entry
            entry = (
                ChallengeEntry.objects
                .filter(
                    challenge=challenge,
                    user=request.user,
                )
                .first()
            )

            answer = None

            if entry is not None:
                answer = (
                    FootballPredictionAnswer.objects
                    .filter(
                        entry=entry,
                        prediction=prediction,
                    )
                    .first()
                )

            user_result = None

            if answer is not None:
                user_result = (
                    FootballChallengeService
                    .serialize_user_prediction_result(
                        answer=answer,
                        match=match,
                    )
                )

            # Only expose the prize pool while the
            # challenge is active.
            prize_pool = None

            if challenge.status in {
                Challenge.STATUS_UPCOMING,
                Challenge.STATUS_LIVE,
            }:
                prize_pool = serialize_decimal(challenge.prize_pool),

            return Response(
                {
                    "challenge": {
                        "id": challenge.id,

                        "title": challenge.title,

                        "status": challenge.status,

                        "entry_fee": serialize_decimal(challenge.entry_fee),

                        "prize_pool": prize_pool,

                        "starts_at": (
                            challenge.starts_at.isoformat()
                            if challenge.starts_at
                            else None
                        ),

                        "ends_at": (
                            challenge.ends_at.isoformat()
                            if challenge.ends_at
                            else None
                        ),
                    },

                    "match": (
                        FootballChallengeService
                        .serialize_match(
                            match
                        )
                    ),

                    "prediction": {
                        "id": prediction.id,

                        "allow_result": (
                            prediction.allow_result
                        ),

                        "allow_exact_score": (
                            prediction.allow_exact_score
                        ),

                        "allow_both_teams_score": (
                            prediction.allow_both_teams_score
                        ),

                        "allow_total_goals": (
                            prediction.allow_total_goals
                        ),

                        "selection_types": (
                            prediction.metadata.get(
                                "selection_types",
                                [],
                            )
                        ),

                        "maximum_points": (
                            prediction.metadata.get(
                                "maximum_points",
                                "0",
                            )
                        ),
                    },

                    "user_prediction": user_result,
                },
                status=status.HTTP_200_OK,
            )

        except FootballChallengeError as exc:

            return Response(
                {
                    "detail": str(exc)
                },
                status=status.HTTP_404_NOT_FOUND,
            )

class FootballChallengeRulesView(APIView):
    """
    Return the authoritative football participation and scoring rules.
    """

    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(
            get_public_football_rules(),
            status=status.HTTP_200_OK,
        )
