import os
from collections.abc import Generator

os.environ["SECRET_KEY"] = "test-secret-key-for-pytest-only-32bytes"
os.environ["ALGORITHM"] = "HS256"
os.environ["ACCESS_TOKEN_EXPIRE_MINUTES"] = "30"
os.environ["DATABASE_URL"] = "sqlite:///:memory:"

import pytest 
from fastapi.testclient import TestClient 
from sqlmodel import Session, SQLModel, create_engine 
from sqlmodel.pool import StaticPool 

from task_manager.database import get_session 
from task_manager.main import app 


@pytest.fixture
def client() -> Generator[TestClient, None, None]:
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    SQLModel.metadata.create_all(engine)

    def override_get_session() -> Generator[Session, None, None]:
        with Session(engine) as session:
            yield session

    app.dependency_overrides[get_session] = override_get_session
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
    SQLModel.metadata.drop_all(engine)
    engine.dispose()


def _register_and_login(
    client: TestClient, name: str, email: str, password: str
) -> dict[str, str]:
    reg = client.post(
        "/auth/register",
        json={"name": name, "email": email, "password": password},
    )
    assert reg.status_code == 201
    login = client.post(
        "/auth/login",
        data={"username": email, "password": password},
    )
    assert login.status_code == 200
    return {"Authorization": f"Bearer {login.json()['access_token']}"}


def test_register_user(client: TestClient):
    response = client.post(
        "/auth/register",
        json={
            "name": "Alice",
            "email": "alice@example.com",
            "password": "strongpassword",
        },
    )

    assert response.status_code == 201
    body = response.json()
    assert isinstance(body["id"], int)
    assert body["name"] == "Alice"
    assert body["email"] == "alice@example.com"
    assert "password" not in body
    assert "hashed_password" not in body


def test_login_returns_bearer_token(client: TestClient):
    client.post(
        "/auth/register",
        json={
            "name": "Alice",
            "email": "alice@example.com",
            "password": "strongpassword",
        },
    )

    response = client.post(
        "/auth/login",
        data={"username": "alice@example.com", "password": "strongpassword"},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["token_type"] == "bearer"
    assert isinstance(body["access_token"], str)
    assert body["access_token"]


def test_tasks_require_auth(client: TestClient):
    response = client.get("/tasks/")

    assert response.status_code == 401


def test_task_crud_flow(client: TestClient):
    headers = _register_and_login(
        client, "Alice", "alice@example.com", "strongpassword"
    )

    created = client.post(
        "/tasks/",
        json={
            "title": "Practice CI/CD",
            "description": "Add smoke tests to pipeline",
        },
        headers=headers,
    )
    assert created.status_code == 201
    task = created.json()
    task_id = task["id"]
    assert task["completed"] is False

    listed = client.get("/tasks/", headers=headers)
    assert listed.status_code == 200
    assert listed.json() == [task]

    patched = client.patch(
        f"/tasks/{task_id}",
        json={"completed": True},
        headers=headers,
    )
    assert patched.status_code == 200
    assert patched.json()["completed"] is True

    deleted = client.delete(f"/tasks/{task_id}", headers=headers)
    assert deleted.status_code == 204

    after_delete = client.get(f"/tasks/{task_id}", headers=headers)
    assert after_delete.status_code == 404


def test_user_cannot_access_another_users_task(client: TestClient):
    alice_headers = _register_and_login(
        client, "Alice", "alice@example.com", "strongpassword"
    )
    bob_headers = _register_and_login(
        client, "Bob", "bob@example.com", "anotherpassword"
    )

    created = client.post(
        "/tasks/",
        json={
            "title": "Private task",
            "description": "Only Alice should see this",
        },
        headers=alice_headers,
    )
    assert created.status_code == 201
    task_id = created.json()["id"]

    response = client.get(f"/tasks/{task_id}", headers=bob_headers)
    assert response.status_code == 404
