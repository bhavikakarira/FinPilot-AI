
from typing import Literal

from pydantic import Field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    APP_NAME: str = "FinPilot AI"

    APP_ENV: Literal[
        "development",
        "testing",
        "production"
    ] = "development"

    DEBUG: bool = False

    ACCESS_TOKEN_EXPIRE_MINUTES: int = Field(
        default=30,
        gt=0,
        le=1440
    )

    JWT_SECRET_KEY: str = Field(min_length=32)

    DATABASE_URL: str

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )

    @model_validator(mode="after")
    def validate_production_settings(self):
        if self.APP_ENV == "production" and self.DEBUG:
            raise ValueError(
                "DEBUG must be False in production"
            )

        if self.APP_ENV == "production":
            if self.JWT_SECRET_KEY.startswith(
                "replace_with_"
            ):
                raise ValueError(
                    "Production JWT secret must be replaced"
                )

        return self


settings = Settings()
