class AppError(Exception):
    status_code = 500
    code = "internal_error"

    def __init__(self, message: str):
        super().__init__(message)
        self.message = message


class ConfigError(AppError):
    status_code = 503
    code = "missing_configuration"


class IndexMissingError(AppError):
    status_code = 503
    code = "index_missing"


class RateLimitError(AppError):
    status_code = 429
    code = "rate_limited"


class UpstreamError(AppError):
    status_code = 502
    code = "upstream_error"
