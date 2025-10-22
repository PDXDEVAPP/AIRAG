
from .models import Base
from .database import engine

# This will create tables if they do not exist
Base.metadata.create_all(bind=engine)
