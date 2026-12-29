from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from task_manager.database import create_db_and_tables
from task_manager.exceptions import register_exception_handlers
from task_manager.routers import auth, tasks

import uvicorn

app = FastAPI()

register_exception_handlers(app)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://localhost:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

def main():
    uvicorn.run("task_manager.main:app", host="0.0.0.0", port=8000)

create_db_and_tables()

app.include_router(auth.router)
app.include_router(tasks.router)