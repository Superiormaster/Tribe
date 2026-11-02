import os
import requests


API_URL = "https://api.openai.com/v1/chat/completions"


class OpenAIError(Exception):
    """Raised when the OpenAI API request fails."""
    pass


def openai_chat(
    prompt,
    system="You are an AI assistant.",
    model="gpt-4.1-mini",
    temperature=0.2,
):
    api_key = os.getenv("OPENAI_API_KEY")

    if not api_key:
        raise OpenAIError(
            "OPENAI_API_KEY is missing."
        )

    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
    }

    payload = {
        "model": model,
        "messages": [
            {
                "role": "system",
                "content": system,
            },
            {
                "role": "user",
                "content": prompt,
            },
        ],
        "temperature": temperature,
    }

    try:
        response = requests.post(
            API_URL,
            headers=headers,
            json=payload,
            timeout=30,
        )

        response.raise_for_status()

    except requests.HTTPError as exc:
        try:
            error_data = response.json()
        except ValueError:
            error_data = {}

        api_error = error_data.get("error", {})

        message = api_error.get(
            "message",
            response.text[:1000],
        )

        error_type = api_error.get("type")
        error_code = api_error.get("code")

        details = (
            f"OpenAI API error "
            f"(HTTP {response.status_code}): {message}"
        )

        if error_type:
            details += f" | type={error_type}"

        if error_code:
            details += f" | code={error_code}"

        raise OpenAIError(details) from exc

    except requests.RequestException as exc:
        raise OpenAIError(
            f"Unable to reach OpenAI API: {exc}"
        ) from exc

    except Exception as exc:
        raise OpenAIError(
            f"Unexpected OpenAI client error: {exc}"
        ) from exc

    try:
        data = response.json()
    except ValueError as exc:
        raise OpenAIError(
            "OpenAI returned an invalid JSON response."
        ) from exc

    try:
        content = data["choices"][0]["message"]["content"]
    except (KeyError, IndexError, TypeError) as exc:
        raise OpenAIError(
            "OpenAI response did not contain a valid message."
        ) from exc

    if not content:
        raise OpenAIError(
            "OpenAI returned an empty response."
        )

    return content