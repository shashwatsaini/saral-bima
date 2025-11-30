<<<<<<< HEAD
from .models import db, User
=======
from models import db, User
>>>>>>> 0af5586 (Integration-1 Implemented)
from werkzeug.security import generate_password_hash

def seed_roles():
    roles = [
        {
            "role": "admin",
            "name": "Admin User",
            "email": "admin@example.com",
            "password": generate_password_hash("admin_password"),  # Hash the password
        },
        {
            "role": "customer",
            "name": "Customer User",
            "email": "customer@example.com",
            "password": generate_password_hash("customer_password"),  # Hash the password
        },
        {
            "role": "user",
            "name": "Regular User",
            "email": "user@example.com",
            "password": generate_password_hash("user_password"),  # Hash the password
        },
    ]

    for role in roles:
        existing_user = User.query.filter_by(email=role["email"]).first()
        if not existing_user:
            new_user = User(
                role=role["role"],
                name=role["name"],
                email=role["email"],
                password=role["password"],  # Ensure passwords are hashed
            )
            db.session.add(new_user)

    try:
        db.session.commit()
        print("Users seeded successfully.")
    except Exception as e:
        db.session.rollback()
        print(f"Error seeding users: {e}")

if __name__ == "__main__":
    from backend.app import app
    with app.app_context():
        seed_roles()