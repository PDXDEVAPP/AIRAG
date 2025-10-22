from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, JSON
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import relationship
import datetime

Base = declarative_base()

class User(Base):
    __tablename__ = 'users'
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True)
    email = Column(String, unique=True, index=True)
    hashed_password = Column(String)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

class Workflow(Base):
    __tablename__ = 'workflows'
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    description = Column(Text)
    owner_id = Column(Integer, ForeignKey('users.id'))
    definition = Column(JSON)  # stores the workflow graph/config
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)
    owner = relationship('User')

class ExecutionLog(Base):
    __tablename__ = 'execution_logs'
    id = Column(Integer, primary_key=True, index=True)
    workflow_id = Column(Integer, ForeignKey('workflows.id'))
    user_id = Column(Integer, ForeignKey('users.id'))
    status = Column(String)
    log = Column(Text)
    started_at = Column(DateTime, default=datetime.datetime.utcnow)
    finished_at = Column(DateTime)
    workflow = relationship('Workflow')
    user = relationship('User')


class Camera(Base):
    __tablename__ = 'cameras'
    id = Column(String, primary_key=True, index=True)
    name = Column(String, index=True)
    stream_url = Column(String)
    fps = Column(Integer, default=5)
    mode = Column(String, default='mock')
    model_path = Column(String, nullable=True)
    provider = Column(String, default='CPUExecutionProvider')
    model_ready = Column(Integer, default=0)  # use 0/1 for boolean portability
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)
