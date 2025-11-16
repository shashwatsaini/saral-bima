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

app = create_app()
celery = celery_init_app(app)

@celery.on_after_finalize.connect
def setup_periodic_tasks(sender, **kwargs):
    sender.add_periodic_task(
        crontab(hour=0, minute=0),
        send_policy_renewal_reminders.s(),
        name='send renewal reminders'
    )

if (__name__ == '__main__'):
    app.run(debug=True)

