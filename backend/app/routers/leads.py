from typing import Optional
from uuid import UUID
import math
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, or_
from sqlalchemy.orm import selectinload

from app.database import get_db
from app.models import User, Lead, ActivityLog
from app.schemas import LeadCapture, LeadCreate, LeadResponse, LeadUpdate, PaginatedResponse, ActivityResponse
from app.dependencies import get_current_user, require_admin

router = APIRouter(prefix="/leads", tags=["leads"])


@router.post("/capture", response_model=LeadResponse, status_code=status.HTTP_201_CREATED)
async def capture_lead(lead_in: LeadCapture, db: AsyncSession = Depends(get_db)):
    new_lead = Lead(
        name=lead_in.name, email=lead_in.email, company=lead_in.company,
        phone=lead_in.phone, source=lead_in.source, status='new'
    )
    db.add(new_lead)
    await db.flush()

    activity = ActivityLog(
        lead_id=new_lead.id, actor_id=None, action="created",
        metadata_={"source": lead_in.source}
    )
    db.add(activity)
    await db.commit()
    await db.refresh(new_lead)

    result = await db.execute(
        select(Lead).options(selectinload(Lead.assigned_user)).where(Lead.id == new_lead.id)
    )
    return result.scalars().first()


@router.get("/", response_model=PaginatedResponse[LeadResponse])
async def get_leads(
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=1000),
    status_filter: Optional[str] = Query(None, alias="status"),
    assigned_to: Optional[str] = Query(None),
    search: Optional[str] = None,
    sort_by: str = "created_at",
    sort_dir: str = "desc",
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = select(Lead).where(Lead.deleted_at.is_(None)).options(selectinload(Lead.assigned_user))

    if current_user.role == 'member':
        query = query.where(Lead.assigned_to == current_user.id)
    else:
        if assigned_to and assigned_to.strip():
            try:
                assigned_uuid = UUID(assigned_to.strip())
                query = query.where(Lead.assigned_to == assigned_uuid)
            except ValueError:
                pass

    if status_filter:
        query = query.where(Lead.status == status_filter)

    if search:
        search_term = f"%{search}%"
        query = query.where(
            or_(
                Lead.name.ilike(search_term),
                Lead.email.ilike(search_term),
                Lead.company.ilike(search_term)
            )
        )

    count_query = select(func.count()).select_from(query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar_one()

    sort_column = getattr(Lead, sort_by, Lead.created_at)
    if sort_dir.lower() == "desc":
        query = query.order_by(sort_column.desc())
    else:
        query = query.order_by(sort_column.asc())

    query = query.limit(size).offset((page - 1) * size)
    result = await db.execute(query)
    items = result.scalars().all()
    pages = math.ceil(total / size) if total > 0 else 0

    return {"items": items, "total": total, "page": page, "size": size, "pages": pages}


@router.get("/{id}", response_model=LeadResponse)
async def get_lead(id: UUID, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    result = await db.execute(
        select(Lead).options(selectinload(Lead.assigned_user)).where(Lead.id == id, Lead.deleted_at.is_(None))
    )
    lead = result.scalars().first()
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    if current_user.role == 'member' and lead.assigned_to != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to view this lead")
    return lead


@router.patch("/{id}", response_model=LeadResponse)
async def update_lead(
    id: UUID, lead_in: LeadUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    result = await db.execute(
        select(Lead).options(selectinload(Lead.assigned_user)).where(Lead.id == id, Lead.deleted_at.is_(None))
    )
    lead = result.scalars().first()
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    if current_user.role == 'member' and lead.assigned_to != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to update this lead")

    if lead_in.assigned_to is not None and lead_in.assigned_to != lead.assigned_to:
        if current_user.role != 'admin':
            raise HTTPException(status_code=403, detail="Not authorized to reassign lead")
        old_assigned = str(lead.assigned_to) if lead.assigned_to else None
        new_assigned = str(lead_in.assigned_to)
        db.add(ActivityLog(lead_id=lead.id, actor_id=current_user.id, action="assigned",
                           metadata_={"from": old_assigned, "to": new_assigned}))
        lead.assigned_to = lead_in.assigned_to

    if lead_in.status is not None and lead_in.status != lead.status:
        db.add(ActivityLog(lead_id=lead.id, actor_id=current_user.id, action="status_changed",
                           metadata_={"from": lead.status, "to": lead_in.status}))
        lead.status = lead_in.status

    update_data = lead_in.model_dump(exclude_unset=True, exclude={"assigned_to", "status"})
    for key, value in update_data.items():
        setattr(lead, key, value)
    if update_data or lead_in.assigned_to is not None or lead_in.status is not None:
        lead.updated_at = datetime.now(timezone.utc)

    await db.commit()
    result = await db.execute(
        select(Lead).options(selectinload(Lead.assigned_user)).where(Lead.id == id)
    )
    return result.scalars().first()


@router.delete("/{id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_lead(id: UUID, db: AsyncSession = Depends(get_db), current_user: User = Depends(require_admin)):
    result = await db.execute(select(Lead).where(Lead.id == id, Lead.deleted_at.is_(None)))
    lead = result.scalars().first()
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    lead.deleted_at = datetime.now(timezone.utc)
    await db.commit()
    return None


@router.get("/{lead_id}/activity", response_model=list[ActivityResponse])
async def get_activity(
    lead_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    result = await db.execute(select(Lead).where(Lead.id == lead_id, Lead.deleted_at.is_(None)))
    lead = result.scalars().first()
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    if current_user.role == 'member' and lead.assigned_to != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")

    activity_result = await db.execute(
        select(ActivityLog)
        .where(ActivityLog.lead_id == lead_id)
        .options(selectinload(ActivityLog.actor))
        .order_by(ActivityLog.created_at.desc())
    )
    return activity_result.scalars().all()