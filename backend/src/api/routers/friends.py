import uuid
from typing import Any
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, or_, and_
from src.database import get_db
from src.models.user import User
from src.models.social import Friendship
from src.schemas.social import FriendRequestCreate, FriendshipResponse, FriendshipUpdate
from src.core.deps import get_current_user

router = APIRouter()


@router.post("/request", response_model=FriendshipResponse, status_code=201)
async def send_friend_request(
    req_in: FriendRequestCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Any:
    """Send a friend request to another user."""
    if current_user.id == req_in.addressee_id:
        raise HTTPException(status_code=400, detail="You cannot send a friend request to yourself")

    # Check if a friendship already exists in either direction
    existing = await db.execute(
        select(Friendship).where(
            or_(
                and_(Friendship.requester_id == current_user.id, Friendship.addressee_id == req_in.addressee_id),
                and_(Friendship.requester_id == req_in.addressee_id, Friendship.addressee_id == current_user.id),
            )
        )
    )
    if existing.scalars().first():
        raise HTTPException(status_code=400, detail="A friend request already exists between these users")

    # Verify addressee exists
    addressee_result = await db.execute(select(User).where(User.id == req_in.addressee_id))
    addressee = addressee_result.scalars().first()
    if not addressee:
        raise HTTPException(status_code=404, detail="User not found")

    friendship = Friendship(
        id=str(uuid.uuid4()),
        requester_id=current_user.id,
        addressee_id=req_in.addressee_id,
        status="pending",
    )
    db.add(friendship)
    await db.commit()
    await db.refresh(friendship)

    return FriendshipResponse(
        id=friendship.id,
        requester_id=friendship.requester_id,
        addressee_id=friendship.addressee_id,
        status=friendship.status,
        created_at=friendship.created_at,
        requester_username=current_user.username,
        requester_avatar=current_user.avatar_url,
        addressee_username=addressee.username,
        addressee_avatar=addressee.avatar_url,
    )


@router.get("/requests", response_model=list[FriendshipResponse])
async def get_friend_requests(
    direction: str = Query("received", pattern="^(sent|received)$"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Any:
    """
    Get pending friend requests.
    direction=received: requests sent TO the current user.
    direction=sent: requests sent BY the current user.
    """
    if direction == "received":
        stmt = select(Friendship).where(
            and_(Friendship.addressee_id == current_user.id, Friendship.status == "pending")
        )
    else:
        stmt = select(Friendship).where(
            and_(Friendship.requester_id == current_user.id, Friendship.status == "pending")
        )

    result = await db.execute(stmt.order_by(Friendship.created_at.desc()))
    friendships = result.scalars().all()

    response = []
    for f in friendships:
        # Eagerly load the related users
        req_result = await db.execute(select(User).where(User.id == f.requester_id))
        requester = req_result.scalars().first()
        addr_result = await db.execute(select(User).where(User.id == f.addressee_id))
        addressee = addr_result.scalars().first()

        response.append(FriendshipResponse(
            id=f.id,
            requester_id=f.requester_id,
            addressee_id=f.addressee_id,
            status=f.status,
            created_at=f.created_at,
            updated_at=f.updated_at,
            requester_username=requester.username if requester else None,
            requester_avatar=requester.avatar_url if requester else None,
            addressee_username=addressee.username if addressee else None,
            addressee_avatar=addressee.avatar_url if addressee else None,
        ))
    return response


@router.patch("/{friendship_id}", response_model=FriendshipResponse)
async def respond_to_request(
    friendship_id: str,
    update_in: FriendshipUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Any:
    """Accept or reject a friend request. Only the addressee can respond."""
    result = await db.execute(select(Friendship).where(Friendship.id == friendship_id))
    friendship = result.scalars().first()

    if not friendship:
        raise HTTPException(status_code=404, detail="Friend request not found")
    if friendship.addressee_id != current_user.id:
        raise HTTPException(status_code=403, detail="Only the recipient can respond to this request")
    if friendship.status != "pending":
        raise HTTPException(status_code=400, detail="This request has already been responded to")

    if update_in.status not in ("accepted", "rejected"):
        raise HTTPException(status_code=400, detail="Status must be 'accepted' or 'rejected'")

    friendship.status = update_in.status
    await db.commit()
    await db.refresh(friendship)

    # Load users for response
    req_result = await db.execute(select(User).where(User.id == friendship.requester_id))
    requester = req_result.scalars().first()

    return FriendshipResponse(
        id=friendship.id,
        requester_id=friendship.requester_id,
        addressee_id=friendship.addressee_id,
        status=friendship.status,
        created_at=friendship.created_at,
        updated_at=friendship.updated_at,
        requester_username=requester.username if requester else None,
        requester_avatar=requester.avatar_url if requester else None,
        addressee_username=current_user.username,
        addressee_avatar=current_user.avatar_url,
    )


@router.get("/list", response_model=list[FriendshipResponse])
async def get_friends(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Any:
    """Get all accepted friends for the current user."""
    result = await db.execute(
        select(Friendship).where(
            and_(
                Friendship.status == "accepted",
                or_(
                    Friendship.requester_id == current_user.id,
                    Friendship.addressee_id == current_user.id,
                ),
            )
        ).order_by(Friendship.updated_at.desc())
    )
    friendships = result.scalars().all()

    response = []
    for f in friendships:
        req_result = await db.execute(select(User).where(User.id == f.requester_id))
        requester = req_result.scalars().first()
        addr_result = await db.execute(select(User).where(User.id == f.addressee_id))
        addressee = addr_result.scalars().first()

        response.append(FriendshipResponse(
            id=f.id,
            requester_id=f.requester_id,
            addressee_id=f.addressee_id,
            status=f.status,
            created_at=f.created_at,
            updated_at=f.updated_at,
            requester_username=requester.username if requester else None,
            requester_avatar=requester.avatar_url if requester else None,
            addressee_username=addressee.username if addressee else None,
            addressee_avatar=addressee.avatar_url if addressee else None,
        ))
    return response


@router.delete("/{friendship_id}", status_code=204)
async def remove_friend(
    friendship_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> None:
    """Remove a friendship or cancel a pending request."""
    result = await db.execute(select(Friendship).where(Friendship.id == friendship_id))
    friendship = result.scalars().first()

    if not friendship:
        raise HTTPException(status_code=404, detail="Friendship not found")

    # Only involved users can delete
    if current_user.id not in (friendship.requester_id, friendship.addressee_id):
        raise HTTPException(status_code=403, detail="Not authorized to delete this friendship")

    await db.delete(friendship)
    await db.commit()
