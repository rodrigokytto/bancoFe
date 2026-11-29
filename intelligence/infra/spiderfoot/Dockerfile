# SpiderFoot Container for Bancofe Intelligence
FROM python:3.9-slim-bullseye

RUN apt-get update && apt-get install -y --no-install-recommends \
    git \
    build-essential \
    libssl-dev \
    libffi-dev \
    libxml2-dev \
    libxslt1-dev \
    zlib1g-dev \
    curl \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /opt/spiderfoot

RUN git clone --depth 1 https://github.com/smicallef/spiderfoot.git . \
    && pip install --no-cache-dir -r requirements.txt

EXPOSE 5001

CMD ["python", "sf.py", "-l", "0.0.0.0:5001"]
