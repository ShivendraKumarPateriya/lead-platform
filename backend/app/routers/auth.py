from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
import random
import string
from datetime import datetime, timezone

from app.database import get_db
from app.models import User, Lead, Note, ActivityLog
from app.schemas import UserCreate, UserResponse, LoginRequest, TokenResponse
from app.auth import hash_password, verify_password, create_access_token
from app.dependencies import get_current_user

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def register(user_in: UserCreate, db: AsyncSession = Depends(get_db)):
    existing = await db.execute(select(User).where(User.email == user_in.email))
    if existing.scalars().first():
        raise HTTPException(status_code=422, detail="Email already registered")

    user = User(
        email=user_in.email,
        full_name=user_in.full_name,
        hashed_pw=hash_password(user_in.password),
        role=user_in.role,
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user


@router.post("/login", response_model=TokenResponse)
async def login(creds: LoginRequest, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.email == creds.email))
    user = result.scalars().first()
    if not user or not verify_password(creds.password, user.hashed_pw):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account is disabled")

    token = create_access_token({"sub": str(user.id), "role": user.role})
    return {"access_token": token, "token_type": "bearer", "user": user}


@router.get("/me", response_model=UserResponse)
async def me(current_user: User = Depends(get_current_user)):
    return current_user


@router.post("/seed-demo", status_code=status.HTTP_201_CREATED)
async def seed_demo(db: AsyncSession = Depends(get_db)):
    """Seed the database with demo admin + member users and 10 realistic leads."""
    # Check if already seeded
    result = await db.execute(select(User).where(User.email == "admin@leadplatform.dev"))
    if result.scalars().first():
        return {"message": "Demo data already seeded"}

    # Create admin
    admin = User(
        email="admin@leadplatform.dev",
        full_name="Alex Admin",
        hashed_pw=hash_password("Admin1234!"),
        role="admin",
    )
    db.add(admin)

    # Create member
    member = User(
        email="member@leadplatform.dev",
        full_name="Morgan Member",
        hashed_pw=hash_password("Member1234!"),
        role="member",
    )
    db.add(member)
    await db.flush()

    statuses = ["new", "contacted", "qualified", "closed_won", "closed_lost"]
    sources = ["form", "referral", "linkedin", "cold_email", "event", "website"]
    companies = [
        "Acme Corp", "Globex", "Initech", "Umbrella", "Stark Industries",
        "Wayne Enterprises", "Oscorp", "Aperture Science", "Cyberdyne", "Weyland Corp"
    ]
    names = [
        "Jordan Lee", "Sam Rivera", "Taylor Kim", "Casey Chen", "Riley Patel",
        "Jamie Torres", "Drew Nguyen", "Quinn Zhao", "Avery Gupta", "Blake Singh"
    ]

    leads = []
    for i in range(10):
        lead = Lead(
            name=names[i],
            email=f"{names[i].lower().replace(' ', '.')}@example.com",
            company=companies[i],
            phone=f"+1-555-{random.randint(1000, 9999)}",
            source=sources[i % len(sources)],
            status=statuses[i % len(statuses)],
            assigned_to=admin.id if i % 2 == 0 else member.id,
        )
        db.add(lead)
        leads.append(lead)

    await db.flush()

    # Add notes and activity
    for lead in leads[:5]:
        note = Note(
            lead_id=lead.id,
            author_id=admin.id,
            body=f"Spoke with {lead.name} — very interested in the enterprise tier.",
        )
        db.add(note)
        activity = ActivityLog(
            lead_id=lead.id,
            actor_id=admin.id,
            action="status_changed",
            metadata_={"from": "new", "to": lead.status},
        )
        db.add(activity)

    await db.commit()
    return {
        "message": "Demo data seeded",
        "admin": {"email": "admin@leadplatform.dev", "password": "Admin1234!"},
        "member": {"email": "member@leadplatform.dev", "password": "Member1234!"},
    }