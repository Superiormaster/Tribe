import os

from django.core.exceptions import ValidationError


DOCUMENT_TYPES = {

    ".docx": {
        "mime": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "category": "document",
    },

    ".doc": {
        "mime": "application/msword",
        "category": "document",
    },

    ".pdf": {
        "mime": "application/pdf",
        "category": "document",
    },

    ".txt": {
        "mime": "text/plain",
        "category": "text",
    },

    ".rtf": {
        "mime": "application/rtf",
        "category": "document",
    },

    ".xlsx": {
        "mime": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "category": "spreadsheet",
    },

    ".xls": {
        "mime": "application/vnd.ms-excel",
        "category": "spreadsheet",
    },

    ".pptx": {
        "mime": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        "category": "presentation",
    },

    ".ppt": {
        "mime": "application/vnd.ms-powerpoint",
        "category": "presentation",
    },

    ".zip": {
        "mime": "application/zip",
        "category": "archive",
    },

    ".csv": {
        "mime": "text/csv",
        "category": "spreadsheet",
    },
}


MAX_DOCUMENT_SIZE = 25 * 1024 * 1024


def detect_document(file):

    filename = os.path.basename(file.name)

    extension = os.path.splitext(
        filename
    )[1].lower()

    document = DOCUMENT_TYPES.get(
        extension
    )

    if not document:

        raise ValidationError(
            "Unsupported document format."
        )

    if file.size <= 0:

        raise ValidationError(
            "Empty files are not allowed."
        )

    if file.size > MAX_DOCUMENT_SIZE:

        raise ValidationError(
            "Document exceeds the 25MB limit."
        )

    return {
        "original_name": filename,
        "extension": extension,
        "content_type": document["mime"],
        "document_type": document["category"],
        "size": file.size,
    }