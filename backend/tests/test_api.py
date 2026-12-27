from fastapi.testclient import TestClient

from app.main import app


def test_health() -> None:
    with TestClient(app) as client:
        response = client.get("/api/v1/health")
        assert response.status_code == 200
        body = response.json()
        assert body["status"] == "ok"
        assert body["database"] == "ok"


def test_unknown_chromosome_returns_structured_404() -> None:
    with TestClient(app) as client:
        response = client.get("/api/v1/chromosomes/99")
        assert response.status_code == 404
        body = response.json()
        assert body["detail"]["code"] == "not_found"


def test_invalid_classification_returns_400() -> None:
    with TestClient(app) as client:
        response = client.get("/api/v1/genes/BRCA1/variants", params={"classification": "bogus"})
        assert response.status_code == 400
        assert response.json()["detail"]["code"] == "bad_request"
