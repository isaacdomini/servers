FROM python:3.11-slim

WORKDIR /app

# Install system dependencies including curl and ca-certificates
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    python3-dev \
    mkvtoolnix \
    ca-certificates \
    curl \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY *.py ./

CMD ["python", "-u", "main.py"]
