import boto3
import posixpath

from django.conf import settings
from botocore.config import Config
from urllib.parse import quote

_document_r2_client = None

def get_document_r2_client():
    global _document_r2_client
    
    if _document_r2_client is None:
        _document_r2_client = boto3.client(
            "s3",
            endpoint_url=settings.AWS_S3_ENDPOINT_URL,
            aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
            aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
            region_name="auto",
            config=Config(
                signature_version="s3v4",
                retries={
                    "max_attempts": 3,
                    "mode": "standard",
                },
            ),
        )
    
    return _document_r2_client

def create_document_download_url(asset, expires_in=600):

    if not asset.file:
        raise ValueError("Document has no stored file.")
    
    client = get_document_r2_client()
    
    storage = asset.file.storage
    
    # Include the configured storage location.
    # Avoid adding it twice if it is already present.
    file_key = asset.file.name
    location = getattr(storage, "location", "").strip("/")
    
    if location:
        normalized_location = location + "/"
    
        if not file_key.startswith(normalized_location):
            file_key = posixpath.join(
                location,
                file_key.lstrip("/"),
            )
    
    filename = quote(
        asset.original_name,
        safe="",
    )
    
    print(
        "[DOCUMENT R2 SIGNING]",
        {
            "bucket": settings.AWS_STORAGE_BUCKET_NAME,
            "file_key": file_key,
            "filename": asset.original_name,
        },
    )
    
    return client.generate_presigned_url(
        "get_object",
        Params={
            "Bucket": settings.AWS_STORAGE_BUCKET_NAME,
            "Key": file_key,
            "ResponseContentType": (
                asset.content_type or "application/octet-stream"
            ),
            "ResponseContentDisposition": (
                f"attachment; filename*=UTF-8''{filename}"
            ),
        },
        ExpiresIn=expires_in,
        HttpMethod="GET",
    )