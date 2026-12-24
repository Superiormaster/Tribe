from django.shortcuts import get_object_or_404
from django.db.models import Q

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework import status

from media.models import DocumentAsset
from chats.models import Message, ChatParticipant

from ..services.document_storage import (
    create_document_download_url,
)


class DocumentDownloadView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, document_id):

        user = request.user

        # 1. Find the document.
        asset = get_object_or_404(
            DocumentAsset,
            document_id=document_id,
            status="ready",
        )

        # 2. The document owner can download their own document.
        if asset.user_id != user.id:

            # Only consider messages that are still available.
            messages = (
                Message.objects
                .filter(
                    documents=asset,
                    is_deleted=False,
                    deleted_by_admin=False,
                )
                .exclude(hidden_for=user)
            )

            # 3. Check whether the user can access the document
            # through a community or chat message.
            community_access = messages.filter(
                community__memberships__user=user,
            ).exists()

            chat_access = messages.filter(
                chat__participants__user=user,
                chat__participants__deleted=False,
            ).exists()

            if not community_access and not chat_access:
                return Response(
                    {
                        "detail": (
                            "You do not have permission "
                            "to download this document."
                        )
                    },
                    status=status.HTTP_403_FORBIDDEN,
                )

        # 4. Generate a temporary private R2 download URL.
        try:
            download_url = create_document_download_url(
                asset,
                expires_in=600,
            )

        except Exception as exc:
            print(
                "DOCUMENT DOWNLOAD URL ERROR:",
                str(exc),
            )

            return Response(
                {
                    "detail": "Unable to generate document download link."
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        # 5. Return the temporary URL.
        return Response(
            {
                "success": True,
                "document_id": asset.document_id,
                "filename": asset.original_name,
                "content_type": asset.content_type,
                "size": asset.size,
                "download_url": download_url,
                "expires_in": 600,
            },
            status=status.HTTP_200_OK,
        )