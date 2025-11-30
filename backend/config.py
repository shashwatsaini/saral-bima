import os
from dotenv import load_dotenv

<<<<<<< HEAD
=======
import secrets
SECRET_KEY = secrets.token_hex(32)


>>>>>>> 0af5586 (Integration-1 Implemented)
load_dotenv()

class Config:
    SQLALCHEMY_DATABASE_URI = os.environ['DATABASE_URL']
<<<<<<< HEAD
    SECRET_KEY = os.environ['SECRET_KEY']
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    JWT_SECRET_KEY = os.environ['JWT_SECRET_KEY']
=======
    # SQLALCHEMY_DATABASE_URI = os.environ.get('DATABASE_URL', 'sqlite:///saralbima.db')
    SECRET_KEY = os.environ['SECRET_KEY']
    # SECRET_KEY = os.environ.get("SECRET_KEY", SECRET_KEY)

    SQLALCHEMY_TRACK_MODIFICATIONS = False
    # JWT_SECRET_KEY = os.environ['JWT_SECRET_KEY']
    # JWT_SECRET_KEY = os.environ.get(
    #     "JWT_SECRET_KEY", SECRET_KEY
    # )
>>>>>>> 0af5586 (Integration-1 Implemented)
    

class DevelopmentConfig(Config):
    DEBUG = True
    WTF_CSRF_ENABLED = False

class ProductionConfig(Config):
    DEBUG = False