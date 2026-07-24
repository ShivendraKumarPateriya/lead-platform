from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.database import get_db
from app.models import Lead, Note
from app.schemas import NoteCreate, NoteResponse
from app.dependencies import get_current_user
from app.models import User

router = APIRouter(prefix="/leads", tags=["notes"])


@router.post("/{lead_id}/notes", response_model=NoteResponse, status_code=status.HTTP_201_CREATED)
async def create_note(
    lead_id: UUID,
    note_in: NoteCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    result = await db.execute(select(Lead).where(Lead.id == lead_id, Lead.deleted_at.is_(None)))
    lead = result.scalars().first()
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    if current_user.role == 'member' and lead.assigned_to != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")

    note = Note(lead_id=lead_id, author_id=current_user.id, body=note_in.body)
    db.add(note)
    await db.commit()
    await db.refresh(note)

    result = await db.execute(
        select(Note).options(selectinload(Note.author)).where(Note.id == note.id)
    )
    return result.scalars().first()


@router.get("/{lead_id}/notes", response_model=list[NoteResponse])
async def get_notes(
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

    notes_result = await db.execute(
        select(Note)
        .where(Note.lead_id == lead_id)
        .options(selectinload(Note.author))
        .order_by(Note.created_at.desc())
    )
    return notes_result.scalars().all()


@router.delete("/{lead_id}/notes/{note_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_note(
    lead_id: UUID,
    note_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    result = await db.execute(
        select(Note).where(Note.id == note_id, Note.lead_id == lead_id)
    )
    note = result.scalars().first()
    if not note:
        raise HTTPException(status_code=404, detail="Note not found")
    if current_user.role != 'admin' and note.author_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to delete this note")
    await db.delete(note)
    await db.commit()
    return None