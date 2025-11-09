from flask import Flask
from flask_sqlalchemy import SQLAlchemy
from flask_migrate import Migrate
from dotenv import load_dotenv
import os
from models import db

def create_app():
    # Load environment variables from .env file
    load_dotenv()

    app = Flask(__name__)

    env = os.getenv('FLASK_ENV', 'local')

    app.config.from_object('config.DevelopmentConfig' if env == 'local' else 'config.ProductionConfig')

    db.init_app(app)
    migrate = Migrate(app, db)

    return app

app = create_app()

if (__name__ == '__main__'):
    app.run(debug=True)

