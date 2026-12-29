
from sqlmodel import Session

from task_manager.database import create_db_and_tables, engine
from task_manager.models import User, Task
from task_manager.security import hash_password


def seed_data():
    create_db_and_tables()

    with Session(engine) as session:

        # Avoid duplicate seed data
        if session.query(User).first():
            print("Database already contains users. Skipping seed.")
            return

        # Create users
        user1 = User(
            name="Shashank",
            email="shashank@example.com",
            hashed_password=hash_password("password123")
        )

        user2 = User(
            name="Rahul",
            email="rahul@example.com",
            hashed_password=hash_password("password456")
        )

        session.add_all([user1, user2])
        session.commit()

        session.refresh(user1)
        session.refresh(user2)

        # Create tasks for Shashank
        tasks_user1 = [
            Task(
                title="Learn FastAPI",
                description="Understand FastAPI fundamentals",
                completed=False,
                user_id=user1.id
            ),
            Task(
                title="Build Task Manager",
                description="Implement CRUD APIs",
                completed=True,
                user_id=user1.id
            )
        ]

        # Create tasks for Rahul
        tasks_user2 = [
            Task(
                title="Learn Docker",
                description="Understand containers",
                completed=False,
                user_id=user2.id
            ),
            Task(
                title="Practice SQL",
                description="Learn SQL queries",
                completed=True,
                user_id=user2.id
            )
        ]

        session.add_all(tasks_user1 + tasks_user2)
        session.commit()

        print("Seed data created successfully!")


if __name__ == "__main__":
    seed_data()
