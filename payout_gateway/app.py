import os
import hmac
import logging

from flask import Flask, request, jsonify
from dotenv import load_dotenv

from flutterwave import (
    FlutterwaveError,
    request_flutterwave,
)

load_dotenv()

app = Flask(__name__)

app.config["MAX_CONTENT_LENGTH"] = 128 * 1024

logging.basicConfig(level=logging.INFO)

logger = logging.getLogger("tribe.payout_gateway")

GATEWAY_SECRET = os.getenv(
    "PAYOUT_GATEWAY_SECRET",
    "",
).strip()

FLW_SECRET_KEY = os.getenv(
    "FLW_SECRET_KEY",
    "",
).strip()


@app.before_request
def validate_configuration():
    if not GATEWAY_SECRET or not FLW_SECRET_KEY:
        return jsonify({
            "ok": False,
            "error": "gateway_configuration_error",
            "message": "Gateway credentials are not configured.",
        }), 503


@app.get("/health")
def health():
    return jsonify({
        "ok": True,
        "service": "tribe-payout-gateway",
    }), 200


def authenticate():
    supplied = request.headers.get(
        "X-Payout-Gateway-Secret",
        "",
    )

    return (
        bool(supplied)
        and hmac.compare_digest(
            supplied,
            GATEWAY_SECRET,
        )
    )


@app.post("/v1/flutterwave/request")
def flutterwave_request():

    if not authenticate():
        return jsonify({
            "ok": False,
            "error": "authentication_failed",
            "message": "Invalid gateway credentials.",
        }), 401

    body = request.get_json(silent=True)

    if not isinstance(body, dict):
        return jsonify({
            "ok": False,
            "error": "invalid_request",
            "message": "A JSON request body is required.",
        }), 400

    method = body.get("method")
    path = body.get("path")
    params = body.get("params")
    payload = body.get("payload")

    if not isinstance(method, str) or not isinstance(path, str):
        return jsonify({
            "ok": False,
            "error": "invalid_request",
            "message": "Invalid method or path.",
        }), 400

    if params is not None and not isinstance(params, dict):
        return jsonify({
            "ok": False,
            "error": "invalid_request",
            "message": "Invalid query parameters.",
        }), 400

    if payload is not None and not isinstance(payload, dict):
        return jsonify({
            "ok": False,
            "error": "invalid_request",
            "message": "Invalid transfer payload.",
        }), 400

    try:
        result = request_flutterwave(
            method,
            path,
            params=params,
            payload=payload,
            secret_key=FLW_SECRET_KEY,
        )

        return jsonify({
            "ok": True,
            "data": result,
        }), 200

    except FlutterwaveError as exc:

        if exc.uncertain:
            error_type = "uncertain"
        else:
            error_type = "request_error"

        logger.warning(
            "Flutterwave request failed: method=%s path=%s type=%s",
            method,
            path,
            error_type,
        )

        return jsonify({
            "ok": False,
            "error": error_type,
            "message": str(exc),
            "http_status": exc.http_status,
            "provider_response": exc.provider_response,
        }), 502


@app.errorhandler(413)
def request_too_large(exc):
    return jsonify({
        "ok": False,
        "error": "request_too_large",
        "message": "Request exceeds the permitted size.",
    }), 413


if __name__ == "__main__":
    app.run(
        host="127.0.0.1",
        port=8765,
        debug=False,
    )
