def chat_options(model: str, temperature: float, token_limit: int) -> dict:
    if model == "openai/gpt-6-luna":
        return {
            "temperature": temperature,
            "max_tokens": token_limit,
            "extra_body": {"reasoning": {"effort": "none"}},
        }
    if model == "gpt-6-luna":
        return {
            "temperature": temperature,
            "max_completion_tokens": token_limit,
            "extra_body": {"reasoning_effort": "none"},
        }
    return {"temperature": temperature, "max_tokens": token_limit}
