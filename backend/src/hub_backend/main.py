"""Application factory and the instance served by uvicorn."""

from collections.abc import AsyncIterator, Sequence
from contextlib import asynccontextmanager
from datetime import UTC, datetime, timedelta

import httpx
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import Engine

from hub_backend.api import catalogue, exams, health, news, spotted, subjects, universities
from hub_backend.collectors.department_news import DepartmentNewsCollector
from hub_backend.collectors.dmi_exams import DmiExamCollector
from hub_backend.collectors.dmi_site import (
    DMI_CRAWL_DELAY_SECONDS,
    DMI_SITE_URL,
    dmi_courses_in_index,
)
from hub_backend.collectors.dmi_subjects import DmiSubjectCollector
from hub_backend.collectors.news_catalogue import (
    DIEEI_CRAWL_DELAY_SECONDS,
    DIEEI_SITE_URL,
    NEWS_PAGES,
    NEWS_UNIVERSITY_ID,
    news_sources,
    pages_in_index,
)
from hub_backend.collectors.telegram_channel import TELEGRAM_DELAY_SECONDS, TelegramChannelReader
from hub_backend.collectors.unict_news import UNICT_CRAWL_DELAY_SECONDS, UnictNewsCollector
from hub_backend.core.background import RepeatingJob, stop_jobs
from hub_backend.core.polite_client import PoliteClient
from hub_backend.core.settings import Settings
from hub_backend.models.exams import CourseExams
from hub_backend.models.index import University
from hub_backend.models.subjects import CourseSubjects
from hub_backend.repositories.catalogue_files import CatalogueFileRepository
from hub_backend.repositories.course_database import SqlCourseCopyRepository
from hub_backend.repositories.database import create_database_engine, upgrade_database
from hub_backend.repositories.index_files import IndexFileRepository
from hub_backend.repositories.news_database import SqlNewsRepository
from hub_backend.repositories.spotted_database import SqlSpottedRepository
from hub_backend.services.catalogue import CatalogueService
from hub_backend.services.exams import ExamService
from hub_backend.services.news import NewsService
from hub_backend.services.spotted import SpottedService, spotted_channels
from hub_backend.services.subjects import SubjectService
from hub_backend.services.universities import UniversityService

SOURCE_TIMEOUT_SECONDS = 10
# The longest time between two looks for courses to read again. Each run reads only those that are
# due, so this is also the longest wait before a course that failed is tried again.
COURSES_CHECK_INTERVAL = timedelta(hours=1)


def utc_now() -> datetime:
    """Return the current moment."""
    return datetime.now(UTC)


def create_course_services(
    engine: Engine, university: University | None, lifetime: timedelta, dmi_client: PoliteClient
) -> tuple[SubjectService, ExamService]:
    """The subjects and the exam dates of the courses in the index, kept in the database.

    A copy older than `lifetime` is read again.
    """
    course_ids = dmi_courses_in_index(university)
    return (
        SubjectService(
            DmiSubjectCollector(dmi_client),
            SqlCourseCopyRepository(engine, "subjects", CourseSubjects),
            course_ids,
            lifetime,
            utc_now,
        ),
        ExamService(
            DmiExamCollector(dmi_client, utc_now),
            SqlCourseCopyRepository(engine, "exams", CourseExams),
            course_ids,
            lifetime,
            utc_now,
        ),
    )


def create_news_service(
    engine: Engine, university: University | None, http: httpx.Client, dmi_client: PoliteClient
) -> NewsService:
    """The news of the pages of the catalogue that are in the index, kept in the database.

    The DMI shares its client with the subjects and the exams, so the delay of its site holds.
    """
    return NewsService(
        SqlNewsRepository(engine),
        news_sources(
            pages_in_index(NEWS_PAGES, university),
            collectors={
                DMI_SITE_URL: DepartmentNewsCollector(dmi_client, DMI_SITE_URL),
                DIEEI_SITE_URL: DepartmentNewsCollector(
                    PoliteClient(http, DIEEI_CRAWL_DELAY_SECONDS), DIEEI_SITE_URL
                ),
            },
            unict=UnictNewsCollector(PoliteClient(http, UNICT_CRAWL_DELAY_SECONDS)),
        ),
        departments=frozenset(department.id for department in university.departments)
        if university
        else frozenset(),
        clock=utc_now,
    )


def create_spotted_service(
    engine: Engine,
    catalogue: CatalogueService,
    universities: Sequence[University],
    http: httpx.Client,
) -> SpottedService:
    """The posts of the Spotted channels of the catalogues, kept in the database.

    One client reads every channel, so the delay holds between any two pages of Telegram.
    """
    return SpottedService(
        SqlSpottedRepository(engine),
        spotted_channels(catalogue.every_channel()),
        universities,
        TelegramChannelReader(PoliteClient(http, TELEGRAM_DELAY_SECONDS)),
        clock=utc_now,
    )


def create_app(settings: Settings | None = None) -> FastAPI:
    """Build the application. Tests pass their own settings."""
    active_settings = settings or Settings()

    @asynccontextmanager
    async def lifespan(application: FastAPI) -> AsyncIterator[None]:
        """Read the index and upgrade the database when the server starts.

        An invalid index stops the server here, and so does an invalid catalogue of a
        university, read next. The data of the courses, the news and the Spotted posts are
        collected in background threads, so the server starts, and answers from the database, even
        without a network.
        Building the application needs neither, so the contract can be exported alone.
        """
        repository = IndexFileRepository(active_settings.index_folder)
        university_service = UniversityService(repository)
        application.state.university_service = university_service
        catalogue_service = CatalogueService(
            CatalogueFileRepository(active_settings.catalogue_folder), university_service.list_all()
        )
        application.state.catalogue_service = catalogue_service
        engine = create_database_engine(active_settings.database_path)
        try:
            upgrade_database(engine)
            with httpx.Client(timeout=SOURCE_TIMEOUT_SECONDS) as http:
                # One client for the whole site: the delay is between any two of its pages.
                dmi_client = PoliteClient(http, DMI_CRAWL_DELAY_SECONDS)
                catania = university_service.find(NEWS_UNIVERSITY_ID)
                subject_service, exam_service = create_course_services(
                    engine, catania, active_settings.courses_refresh_interval, dmi_client
                )
                application.state.subject_service = subject_service
                application.state.exam_service = exam_service

                def refresh_courses() -> None:
                    """The subjects first: they take one page per course, the exams take four."""
                    subject_service.refresh()
                    exam_service.refresh()

                courses_collection = RepeatingJob(
                    refresh_courses,
                    min(COURSES_CHECK_INTERVAL, active_settings.courses_refresh_interval),
                    name="courses",
                )
                news_service = create_news_service(engine, catania, http, dmi_client)
                application.state.news_service = news_service
                interval = active_settings.news_refresh_interval
                collection = RepeatingJob(
                    news_service.refresh,
                    interval,
                    name="news",
                    first_delay=news_service.time_until_due(interval),
                )
                spotted_service = create_spotted_service(
                    engine, catalogue_service, university_service.list_all(), http
                )
                application.state.spotted_service = spotted_service
                spotted_service.forget_old_posts()
                spotted_interval = active_settings.spotted_refresh_interval
                spotted_collection = RepeatingJob(
                    spotted_service.refresh,
                    spotted_interval,
                    name="spotted",
                    first_delay=spotted_service.time_until_due(spotted_interval),
                )
                if active_settings.collect_courses:
                    courses_collection.start()
                if active_settings.collect_news:
                    collection.start()
                if active_settings.collect_spotted:
                    spotted_collection.start()
                try:
                    yield
                finally:
                    stop_jobs([courses_collection, collection, spotted_collection])
        finally:
            engine.dispose()

    application = FastAPI(title=active_settings.app_name, lifespan=lifespan)
    # Any web page can read the data: it is public, and there is no login to protect.
    application.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["GET"])
    application.include_router(health.router)
    application.include_router(universities.router)
    application.include_router(subjects.router)
    application.include_router(exams.router)
    application.include_router(news.router)
    application.include_router(catalogue.router)
    application.include_router(spotted.router)
    return application


app = create_app()
