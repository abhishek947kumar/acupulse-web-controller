"""add footstep count

Revision ID: a1b2c3d4e5f6
Revises: 759e32e5a8cb
Create Date: 2026-09-24 18:00:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'a1b2c3d4e5f6'
down_revision: Union[str, None] = '759e32e5a8cb'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('devices', sa.Column('footstep_count', sa.Integer(), nullable=False, server_default='0'))
    op.add_column('therapy_sessions', sa.Column('footstep_count', sa.Integer(), nullable=True, server_default='0'))


def downgrade() -> None:
    op.drop_column('therapy_sessions', 'footstep_count')
    op.drop_column('devices', 'footstep_count')
