# Westminster agents (chat, evidence, watch) for Fly.io. Secrets come from `fly secrets`, never the image.
FROM node:22-bookworm-slim AS node

FROM python:3.12-slim-bookworm
COPY --from=node /usr/local/bin/node /usr/local/bin/node
ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1
WORKDIR /app
COPY agent/requirements.txt agent/requirements.txt
RUN pip install --no-cache-dir -r agent/requirements.txt
COPY agent agent
COPY public/mp-directory public/mp-directory
COPY deploy deploy
CMD ["python", "deploy/run_agents.py"]
