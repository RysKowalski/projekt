import os
from datetime import UTC, datetime, timedelta
from io import BytesIO
from typing import Annotated

import jwt
from dotenv import load_dotenv
from fastapi import (
    APIRouter,
    Depends,
    FastAPI,
    HTTPException,
    Response,
    status,
)
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from jwt.exceptions import InvalidTokenError
from pwdlib import PasswordHash
from pydantic import BaseModel

from backend import Font
from database import Database, Project, User, UserInDb
from declarations import Bitmaps
from encryption import Encryption


class Token(BaseModel):
    access_token: str
    token_type: str


class TokenData(BaseModel):
    username: str


class RegisterData(BaseModel):
    username: str
    password: str


class CreateProjectData(BaseModel):
    name: str


class ID(BaseModel):
    id: int


class ProjectData(BaseModel):
    id: int
    name: str


load_dotenv()
# openssl rand -hex 32
HASHING_KEY: str | None = os.getenv("HASHING_KEY")
if HASHING_KEY is None:
    raise LookupError('environment variable "HASHING_KEY" is not present')


ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 120

# from cryptography.fernet import Fernet
# Fernet.generate_key()
ENCRYPTION_KEY: str | None = os.getenv("ENCRYPTION_KEY")
if ENCRYPTION_KEY is None:
    raise LookupError('environment variable "ENCRYPTION_KEY" is not present')

encryption: Encryption = Encryption(ENCRYPTION_KEY)
db: Database = Database(encryption)

fontMaker: Font = Font()

password_hash = PasswordHash.recommended()

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="api/token")
app = FastAPI()
app.frontend("/", directory="frontend")

api_router: APIRouter = APIRouter(prefix="/api")


def verify_password(plain_password, hashed_password) -> bool:
    return password_hash.verify(plain_password, hashed_password)


def get_password_hash(value: str) -> str:
    return password_hash.hash(value)


def authenticate_user(username: str, password: str) -> User | None:
    user: UserInDb | None = db.get_user(username)
    if not user:
        return
    if not verify_password(password, user.password_hash):
        return
    return User(user.id, username, user.created)


def create_access_token(data: dict, expires_delta: timedelta | None = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.now(UTC) + expires_delta
    else:
        expire = datetime.now(UTC) + timedelta(minutes=15)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, HASHING_KEY, algorithm=ALGORITHM)  # type: ignore
    return encoded_jwt


async def get_current_user(
    token: Annotated[str, Depends(oauth2_scheme)],
) -> User | None:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )

    try:
        payload = jwt.decode(token, HASHING_KEY, algorithms=[ALGORITHM])  # type: ignore
        username = payload.get("sub")

        if username is None:
            raise credentials_exception

    except InvalidTokenError:
        raise credentials_exception

    user: UserInDb | None = db.get_user(username)
    if user is None:
        return
    return User(user.id, username, user.created)


async def get_project_id(
    project_id: ID, current_user: Annotated[User, Depends(get_current_user)]
) -> int:
    avalible_projects: list[tuple[int, str]] = db.get_project_list(current_user.id)
    project_ids: list[int] = [p[0] for p in avalible_projects]

    if project_id.id not in project_ids:
        raise HTTPException(
            status.HTTP_403_FORBIDDEN,
            detail="No permission to access this project",
        )
    return project_id.id


@api_router.post("/token")
async def login_for_access_token(
    form_data: Annotated[OAuth2PasswordRequestForm, Depends()],
) -> Token:
    user = authenticate_user(form_data.username, form_data.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user.username}, expires_delta=access_token_expires
    )
    return Token(access_token=access_token, token_type="bearer")


@api_router.get("/ttf")  # get requests cannot have a body
async def get_ttf(
    project_id: int,
    _: Annotated[int, Depends(get_current_user)],
) -> Response:
    project: Project | None = db.get_project(project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="Project not found")

    font: BytesIO = fontMaker.create_font(db.get_bitmap(project_id), project.name)
    return Response(
        content=font.getvalue(),
        media_type="font/ttf",
        headers={
            "Content-Disposition": f'attachment; filename="{project.name}.ttf"',
        },
    )


@api_router.post("/register")
def register(data: RegisterData) -> None:
    if db.get_user(data.username) is not None:
        raise HTTPException(
            status.HTTP_409_CONFLICT, f"user '{data.username}' already exists"
        )

    db.add_user(data.username, get_password_hash(data.password))


@api_router.get("/me")
async def read_users_me(
    current_user: Annotated[User, Depends(get_current_user)],
) -> User:
    return current_user


@api_router.delete("/delete_user")
def delete_user(current_user: Annotated[User, Depends(get_current_user)]) -> None:
    db.delete_user(current_user.id)


@api_router.post("/create_project")
def create_project(
    create_project_data: CreateProjectData,
    user: Annotated[User, Depends(get_current_user)],
) -> ID:
    return ID(id=db.add_project(user.id, create_project_data.name))


@api_router.delete("/delete_project")
def delete_project(project_id: Annotated[int, Depends(get_project_id)]) -> None:
    db.delete_project(project_id)


@api_router.get("/project_list")
def get_project_list(
    current_user: Annotated[User, Depends(get_current_user)],
) -> list[ProjectData]:
    l = db.get_project_list(current_user.id)
    return [ProjectData(id=d[0], name=d[1]) for d in l]


@api_router.get("/project")
def get_project(
    id: int, _: Annotated[int, Depends(get_current_user)]
) -> Project | None:
    return db.get_project(id)


@api_router.put("/bitmaps")
def put_bitmaps(
    bitmaps: Bitmaps,
    project_id: Annotated[int, Depends(get_project_id)],
) -> None:
    db.set_bitmap(project_id, bitmaps)


@api_router.get("/bitmaps")
def get_bitmaps(id: int, _: Annotated[int, Depends(get_current_user)]) -> Bitmaps:
    return db.get_bitmap(id)


app.include_router(api_router)
