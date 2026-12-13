import random
import string

from sqlmodel import Session

from app.core.security import hash_password, verify_password, create_access_token
from app.models.user import User
from app.repositories.user_repo import UserRepository
from app.schemas.user_schema import UserCreate, UserLogin, Token


def _generate_patient_code() -> str:
    digits = "".join(random.choices(string.digits, k=4))
    letter = random.choice(string.ascii_uppercase)
    return f"AP-{digits}-{letter}"


class AuthService:
    def __init__(self, db: Session):
        self.db = db
        self.user_repo = UserRepository(db)

    def register(self, data: UserCreate) -> User:
        existing = self.user_repo.get_by_email(data.email)
        if existing:
            raise ValueError("Email already registered")

        # Ensure patient_code is unique (retry on rare collision)
        code = _generate_patient_code()
        while self.user_repo.get_by_patient_code(code):
            code = _generate_patient_code()

        user = User(
            email=data.email,
            hashed_password=hash_password(data.password),
            full_name=data.full_name,
            age=data.age,
            patient_code=code,
        )
        return self.user_repo.create(user)

    def login(self, data: UserLogin) -> Token:
        user = self.user_repo.get_by_email(data.email)
        if not user or not verify_password(data.password, user.hashed_password):
            raise ValueError("Invalid email or password")
        if not user.is_active:
            raise ValueError("Account is disabled")

        access_token = create_access_token(data={"sub": str(user.id)})
        return Token(access_token=access_token)

    def change_password(self, user_id, data) -> None:
        user = self.user_repo.get(user_id)
        if not user or not verify_password(data.current_password, user.hashed_password):
            raise ValueError("Current password is incorrect")
        new_hashed = hash_password(data.new_password)
        self.user_repo.update(user, {"hashed_password": new_hashed})

    def reset_password(self, email: str, new_password: str) -> None:
        user = self.user_repo.get_by_email(email.strip().lower())
        if not user:
            raise ValueError("No account found with that email address")
        new_hashed = hash_password(new_password)
        self.user_repo.update(user, {"hashed_password": new_hashed})