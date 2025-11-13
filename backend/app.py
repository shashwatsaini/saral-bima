from flask import Flask
from flask_sqlalchemy import SQLAlchemy
from flask_migrate import Migrate
from dotenv import load_dotenv
import os
from models import db
from apis import register_blueprint

def create_app():
    # Load environment variables from .env file
    load_dotenv()

    app = Flask(__name__)

    env = os.getenv('FLASK_ENV', 'local')

    app.config.from_object('config.DevelopmentConfig' if env == 'local' else 'config.ProductionConfig')
    register_blueprint(app)

    db.init_app(app)
    migrate = Migrate(app, db)

    return app

app = create_app()

if (__name__ == '__main__'):
    app.run(debug=True)

