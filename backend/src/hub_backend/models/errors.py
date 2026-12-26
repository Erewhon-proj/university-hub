"""Body of the error answers."""

from hub_backend.models.base import ApiModel


class ErrorMessage(ApiModel):
    """Same shape FastAPI gives to an HTTPException."""

    detail: str
