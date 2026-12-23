FROM python:3.12-slim
WORKDIR /app
COPY services/ai-worker/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY services/ai-worker/app ./app
EXPOSE 8001
HEALTHCHECK --interval=30s --timeout=5s CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8001/health')" || exit 1
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8001"]
