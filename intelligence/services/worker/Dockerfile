FROM python:3.12-slim-bookworm

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1

RUN apt-get update && apt-get install -y --no-install-recommends \
    curl \
    git \
    build-essential \
    libpq-dev \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY services/worker/requirements.txt /app/requirements.txt
RUN pip install --no-cache-dir -r requirements.txt

# Instala ferramentas OSINT CLI diretamente
RUN pip install --no-cache-dir maigret holehe sherlock-project

COPY services/worker /app/services/worker

CMD ["celery", "-A", "services.worker.tasks.celery_app", "worker", "--loglevel=info", "--concurrency=4"]
