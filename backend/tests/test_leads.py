import pytest
from app.models import Lead


@pytest.mark.asyncio
async def test_capture_lead_no_auth(client):
    response = await client.post("/api/v1/leads/capture", json={
        "name": "Test Lead",
        "email": "lead@test.com",
        "company": "ACME",
        "source": "form"
    })
    assert response.status_code == 201
    data = response.json()
    assert data["name"] == "Test Lead"
    assert data["status"] == "new"


@pytest.mark.asyncio
async def test_get_leads_requires_auth(client):
    response = await client.get("/api/v1/leads/")
    assert response.status_code == 401


@pytest.mark.asyncio
async def test_admin_can_list_all_leads(admin_client):
    # Create two leads
    await admin_client.post("/api/v1/leads/capture", json={
        "name": "Lead One", "email": "one@test.com"
    })
    await admin_client.post("/api/v1/leads/capture", json={
        "name": "Lead Two", "email": "two@test.com"
    })
    response = await admin_client.get("/api/v1/leads/")
    assert response.status_code == 200
    data = response.json()
    assert data["total"] >= 2
    assert "items" in data


@pytest.mark.asyncio
async def test_update_lead_status(admin_client):
    create_resp = await admin_client.post("/api/v1/leads/capture", json={
        "name": "Status Lead", "email": "status@test.com"
    })
    lead_id = create_resp.json()["id"]

    update_resp = await admin_client.patch(f"/api/v1/leads/{lead_id}", json={"status": "contacted"})
    assert update_resp.status_code == 200
    assert update_resp.json()["status"] == "contacted"


@pytest.mark.asyncio
async def test_member_only_sees_assigned_leads(admin_client, member_client, member_user):
    # Create lead and assign to member
    create_resp = await admin_client.post("/api/v1/leads/capture", json={
        "name": "Member Lead", "email": "mlead@test.com"
    })
    lead_id = create_resp.json()["id"]
    await admin_client.patch(f"/api/v1/leads/{lead_id}", json={"assigned_to": str(member_user.id)})

    # Create unassigned lead
    await admin_client.post("/api/v1/leads/capture", json={
        "name": "Unassigned", "email": "unassigned@test.com"
    })

    response = await member_client.get("/api/v1/leads/")
    assert response.status_code == 200
    data = response.json()
    # Member should only see their assigned lead
    assert data["total"] == 1
    assert data["items"][0]["name"] == "Member Lead"


@pytest.mark.asyncio
async def test_delete_lead_requires_admin(member_client, admin_client):
    create_resp = await admin_client.post("/api/v1/leads/capture", json={
        "name": "Del Lead", "email": "del@test.com"
    })
    lead_id = create_resp.json()["id"]
    response = await member_client.delete(f"/api/v1/leads/{lead_id}")
    assert response.status_code == 403


@pytest.mark.asyncio
async def test_admin_can_delete_lead(admin_client):
    create_resp = await admin_client.post("/api/v1/leads/capture", json={
        "name": "Delete Me", "email": "deleteme@test.com"
    })
    lead_id = create_resp.json()["id"]
    response = await admin_client.delete(f"/api/v1/leads/{lead_id}")
    assert response.status_code == 204


@pytest.mark.asyncio
async def test_get_lead_activity(admin_client):
    create_resp = await admin_client.post("/api/v1/leads/capture", json={
        "name": "Activity Lead", "email": "activity@test.com"
    })
    lead_id = create_resp.json()["id"]
    await admin_client.patch(f"/api/v1/leads/{lead_id}", json={"status": "qualified"})

    activity_resp = await admin_client.get(f"/api/v1/leads/{lead_id}/activity")
    assert activity_resp.status_code == 200
    activities = activity_resp.json()
    assert len(activities) >= 1
    assert any(a["action"] == "status_changed" for a in activities)