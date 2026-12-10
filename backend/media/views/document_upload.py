from django.core.exceptions import ValidationError
from django.db import transaction

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.parsers import MultiPartParser, FormParser

from ..models import DocumentAsset
from ..services.documents import detect_document


class DocumentUploadView(APIView):

    permission_classes = [IsAuthenticated]

    parser_classes = [
        MultiPartParser,
        FormParser,
    ]

    def post(self, request):

        uploaded_file = request.FILES.get("file")

        if not uploaded_file:

            return Response(
                {
                    "detail": "No file provided."
                },
                status=400,
            )

        try:

            metadata = detect_document(
                uploaded_file
            )

        except ValidationError as exc:

            return Response(
                {
                    "detail": exc.messages
                },
                status=400,
            )

        with transaction.atomic():

            asset = DocumentAsset.objects.create(
                user=request.user,

                file=uploaded_file,

                original_name=metadata["original_name"],

                extension=metadata["extension"],

                content_type=metadata["content_type"],

                document_type=metadata["document_type"],

                size=metadata["size"],

                status="ready",
            )

        return Response(
            {
                "success": True,

                "document": {
                    "id": asset.pk,
                    "document_id": asset.document_id,
                    "name": asset.original_name,
                    "extension": asset.extension,
                    "content_type": asset.content_type,
                    "document_type": asset.document_type,
                    "size": asset.size,
                    "url": request.build_absolute_uri(
                        asset.file.url
                    ),
                    "status": asset.status,
                }
            },
            status=201,
        )