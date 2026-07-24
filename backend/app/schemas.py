from pydantic import BaseModel, ConfigDict, Field, field_serializer
from typing import Optional, List, Generic, TypeVar
from uuid import UUID
from datetime import datetime

T = TypeVar('T')


class UserResponse(BaseModel):
    id: UUID
    email: str
    full_name: str
    role: str
    is_active: bool
    created_at: datetime

    @field_serializer('id')
    def serialize_id(self, id: UUID, _info):
        return str(id)

    model_config = ConfigDict(from_attributes=True)


class UserCreate(BaseModel):
    email: str
    full_name: str
    password: str
    role: str = 'member'


class UserUpdate(BaseModel):
    role: Optional[str] = None
    is_active: Optional[bool] = None


class LoginRequest(BaseModel):
    email: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = 'bearer'
    user: UserResponse


class LeadCapture(BaseModel):
    name: str
    email: str
    company: Optional[str] = None
    phone: Optional[str] = None
    source: Optional[str] = 'form'


class LeadCreate(BaseModel):
    name: str
    email: str
    company: Optional[str] = None
    phone: Optional[str] = None
    source: Optional[str] = 'manual'


class LeadResponse(BaseModel):
    id: UUID
    name: str
    email: str
    company: Optional[str] = None
    phone: Optional[str] = None
    source: Optional[str] = None
    status: str
    assigned_to: Optional[UUID] = None
    created_at: datetime
    updated_at: datetime
    assigned_user: Optional[UserResponse] = None

    @field_serializer('id', 'assigned_to')
    def serialize_uuid(self, u: Optional[UUID], _info):
        return str(u) if u else None

    model_config = ConfigDict(from_attributes=True)


class LeadUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    company: Optional[str] = None
    phone: Optional[str] = None
    status: Optional[str] = None
    assigned_to: Optional[UUID] = None


class NoteCreate(BaseModel):
    body: str


class NoteResponse(BaseModel):
    id: UUID
    lead_id: UUID
    author_id: UUID
    body: str
    created_at: datetime
    author: Optional[UserResponse] = None

    @field_serializer('id', 'lead_id', 'author_id')
    def serialize_uuid(self, u: UUID, _info):
        return str(u)

    model_config = ConfigDict(from_attributes=True)


class ActivityResponse(BaseModel):
    id: UUID
    lead_id: UUID
    actor_id: Optional[UUID] = None
    action: str
    metadata: Optional[dict] = Field(default=None, alias="metadata_")
    created_at: datetime
    actor: Optional[UserResponse] = None

    @field_serializer('id', 'lead_id', 'actor_id')
    def serialize_uuid(self, u: Optional[UUID], _info):
        return str(u) if u else None

    model_config = ConfigDict(from_attributes=True, populate_by_name=True)


class PaginatedResponse(BaseModel, Generic[T]):
    items: List[T]
    total: int
    page: int
    size: int
    pages: int

    model_config = ConfigDict(from_attributes=True)