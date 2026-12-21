import os
import hmac
import logging

from flask import Flask, request, jsonify
from dotenv import load_dotenv

from flutterwave import (
    FlutterwaveError,
    request_flutterwave,
)

from sports import (
    SportsGatewayError,
    request_api_football,
)


load_dotenv()

app = Flask(__name__)

app.config["MAX_CONTENT_LENGTH"] = 128 * 1024

logging.basicConfig(level=logging.INFO)

logger = logging.getLogger(
    "tribe.gateway"
)


# =====================================================
# GATEWAY CONFIGURATION
# =====================================================

PAYOUT_GATEWAY_SECRET = os.getenv(
    "PAYOUT_GATEWAY_SECRET",
    "",
).strip()

FLW_SECRET_KEY = os.getenv(
    "FLW_SECRET_KEY",
    "",
).strip()


SPORTS_GATEWAY_SECRET = os.getenv(
    "SPORTS_GATEWAY_SECRET",
    "",
).strip()

API_FOOTBALL_KEY = os.getenv(
    "API_FOOTBALL_KEY",
    "",
).strip()


# =====================================================
# HEALTH CHECK
# =====================================================

@app.get("/health")
def health():

    return jsonify({
        "ok": True,
        "service": "tribe-gateway",
        "services": {
            "payout": bool(
                PAYOUT_GATEWAY_SECRET
                and FLW_SECRET_KEY
            ),

            "sports": bool(
                SPORTS_GATEWAY_SECRET
                and API_FOOTBALL_KEY
            ),
        },
    }), 200


# =====================================================
# AUTHENTICATION
# =====================================================

def authenticate_payout():

    supplied = request.headers.get(
        "X-Payout-Gateway-Secret",
        "",
    )

    return (
        bool(supplied)
        and bool(PAYOUT_GATEWAY_SECRET)
        and hmac.compare_digest(
            supplied,
            PAYOUT_GATEWAY_SECRET,
        )
    )


def authenticate_sports():

    supplied = request.headers.get(
        "X-Sports-Gateway-Secret",
        "",
    )

    return (
        bool(supplied)
        and bool(SPORTS_GATEWAY_SECRET)
        and hmac.compare_digest(
            supplied,
            SPORTS_GATEWAY_SECRET,
        )
    )


# =====================================================
# FLUTTERWAVE PAYOUT GATEWAY
# =====================================================

@app.post("/v1/flutterwave/request")
def flutterwave_request():

    if not authenticate_payout():

        return jsonify({
            "ok": False,
            "error": "authentication_failed",
            "message": "Invalid gateway credentials.",
        }), 401

    if not FLW_SECRET_KEY:

        return jsonify({
            "ok": False,
            "error": "gateway_configuration_error",
            "message": "Flutterwave credentials are not configured.",
        }), 503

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

        error_type = (
            "uncertain"
            if exc.uncertain
            else "request_error"
        )

        logger.warning(
            "Flutterwave request failed: "
            "method=%s path=%s type=%s",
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


# =====================================================
# SPORTS API GATEWAY
# =====================================================

@app.post("/v1/sports/request")
def sports_request():

    if not authenticate_sports():

        return jsonify({
            "ok": False,
            "error": "authentication_failed",
            "message": "Invalid gateway credentials.",
        }), 401

    if not API_FOOTBALL_KEY:

        return jsonify({
            "ok": False,
            "error": "gateway_configuration_error",
            "message": "API-Football credentials are not configured.",
        }), 503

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

    try:

        result = request_api_football(
            method,
            path,
            params=params,
            api_key=API_FOOTBALL_KEY,
        )

        return jsonify({
            "ok": True,
            "data": result["data"],
            "provider_headers": result["provider_headers"],
            "http_status": result["http_status"],
        }), 200

    except SportsGatewayError as exc:

        logger.warning(
            "Sports provider request failed: "
            "method=%s path=%s status=%s",
            method,
            path,
            exc.http_status,
        )

        return jsonify({
            "ok": False,
            "error": "sports_request_error",
            "message": str(exc),
            "http_status": exc.http_status,
            "provider_response": exc.provider_response,
        }), 502


# =====================================================
# REQUEST SIZE ERROR
# =====================================================

@app.errorhandler(413)
def request_too_large(exc):

    return jsonify({
        "ok": False,
        "error": "request_too_large",
        "message": "Request exceeds the permitted size.",
    }), 413


# =====================================================
# LOCAL DEVELOPMENT
# =====================================================

if __name__ == "__main__":

    app.run(
        host="127.0.0.1",
        port=8765,
        debug=False,
    )