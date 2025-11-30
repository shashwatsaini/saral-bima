from flask import Flask
from flask_sqlalchemy import SQLAlchemy
from flask_migrate import Migrate
from dotenv import load_dotenv
import os
from .models import db
from .apis import register_blueprint
from .celery_init import celery_init_app
from .celery_tasks import send_policy_renewal_reminders
from celery.schedules import crontab
from flask_jwt_extended import JWTManager
from .jwt_integration import init_jwt
from .apis.auth_api import auth_bp
<<<<<<< HEAD

def create_app():
    # Load environment variables from .env file
    load_dotenv()

    app = Flask(__name__)

    env = os.getenv('FLASK_ENV', 'local')

    app.config.from_object('backend.config.DevelopmentConfig' if env == 'local' else 'backend.config.ProductionConfig')
    register_blueprint(app)

    jwt = JWTManager(app)
    init_jwt(jwt)

    db.init_app(app)
    migrate = Migrate(app, db, directory='backend/migrations')

    return app

=======
from flask_cors import CORS

# def create_app():
#     # Load environment variables from .env file
#     load_dotenv()

#     app = Flask(__name__)

#     env = os.getenv('FLASK_ENV', 'local')

#     app.config.from_object('backend.config.DevelopmentConfig' if env == 'local' else 'backend.config.ProductionConfig')
#     register_blueprint(app)

#     jwt = JWTManager(app)
#     init_jwt(jwt)

#     db.init_app(app)
#     migrate = Migrate(app, db, directory='backend/migrations')

#     return app

migrate = Migrate()

def create_app():
    load_dotenv()
    app = Flask(__name__)

    # Enable CORS for API endpoints during development so browser requests succeed
    # This allows the frontend dev server (different origin) to call the Flask API.
    CORS(app, resources={r"/api/*": {"origins": "*"}})

    env = os.getenv('FLASK_ENV', 'local')
    app.config.from_object('backend.config.DevelopmentConfig' if env == 'local' else 'backend.config.ProductionConfig')

    # Detect migration commands
    import sys
    is_migration_command = any(cmd in sys.argv for cmd in ["db", "migrate", "upgrade", "downgrade"])

    # Initialize DB + Migrate correctly
    db.init_app(app)
    migrate.init_app(app, db,  directory='backend/migrations')

    from backend import models

    # Load blueprints only when NOT migrating
    if not is_migration_command:
        register_blueprint(app)
        jwt = JWTManager(app)
        init_jwt(jwt)

    return app


>>>>>>> 0af5586 (Integration-1 Implemented)
app = create_app()
celery = celery_init_app(app)

@celery.on_after_finalize.connect
def setup_periodic_tasks(sender, **kwargs):
    sender.add_periodic_task(
        crontab(hour=0, minute=0),
        send_policy_renewal_reminders.s(),
        name='send renewal reminders'
    )

<<<<<<< HEAD
=======
# New: create_db helper that prefers migrations, falls back to create_all()
import importlib
import os
import click

def create_db(app_instance=None, use_migrations=True):
    """
    Create DB tables for models defined in backend.models.
    If use_migrations is True and backend/migrations exists, attempt flask-migrate upgrade.
    Otherwise fall back to models.db.create_all().
    """
    app_ctx = app_instance or app
    # ensure models are imported so metadata is registered
    importlib.import_module("backend.models")
    from backend import models as backend_models

    with app_ctx.app_context():
        migrations_dir = os.path.join(os.path.dirname(__file__), 'migrations')
        if use_migrations and os.path.isdir(migrations_dir):
            try:
                # perform alembic upgrade to head using flask-migrate
                from flask_migrate import upgrade as _upgrade
                _upgrade()
                print("Database upgraded using migrations.")
                return
            except Exception as e:
                # fallback to create_all if migrations fail
                print("Migrations upgrade failed, falling back to create_all():", e)

        backend_models.db.create_all()
        print("Database tables created with create_all().")

@app.cli.command("create-db")
@click.option("--no-migrate", is_flag=True, help="Do not run migrations; use create_all()")
def _create_db_cmd(no_migrate):
    """Usage: flask create-db [--no-migrate]"""
    create_db(use_migrations=not no_migrate)

>>>>>>> 0af5586 (Integration-1 Implemented)
if (__name__ == '__main__'):
    app.run(debug=True)

