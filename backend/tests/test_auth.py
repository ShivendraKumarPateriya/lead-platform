import pytest


@pytest.mark.asyncio
async def test_register_creates_user(client):
    response = await client.post("/api/v1/auth/register", json={
        "email": "newuser@test.com",
        "full_name": "New User",
        "password": "Password123!",
        "role": "member"
    })
    assert response.status_code == 201
    data = response.json()
    assert data["email"] == "newuser@test.com"
    assert "id" in data
    assert data["full_name"] == "New User"


@pytest.mark.asyncio
async def test_register_duplicate_email_returns_422(client):
    user_data = {
        "email": "dup@test.com",
        "full_name": "Dup User",
        "password": "Password123!",
        "role": "member"
    }
    await client.post("/api/v1/auth/register", json=user_data)
    response = await client.post("/api/v1/auth/register", json=user_data)
    assert response.status_code == 422


@pytest.mark.asyncio
async def test_login_returns_jwt(client, member_user):
    response = await client.post("/api/v1/auth/login", json={
        "email": "member@test.com",
        "password": "TestMember123!"
    })
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"
    assert data["user"]["email"] == "member@test.com"


@pytest.mark.asyncio
async def test_login_wrong_password_returns_401(client, member_user):
    response = await client.post("/api/v1/auth/login", json={
        "email": "member@test.com",
        "password": "wrong"
    })
    assert response.status_code == 401


@pytest.mark.asyncio
async def test_protected_route_without_token_returns_401(client):
    response = await client.get("/api/v1/auth/me")
    assert response.status_code == 401


@pytest.mark.asyncio
async def test_member_cannot_access_admin_route(member_client):
    response = await member_client.get("/api/v1/users/")
    assert response.status_code == 403


@pytest.mark.asyncio
async def test_me_returns_current_user(admin_client, admin_user):
    response = await admin_client.get("/api/v1/auth/me")
    assert response.status_code == 200
    data = response.json()
    assert data["email"] == "admin@test.com"
    assert data["role"] == "admin"