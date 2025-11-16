import os

BROKER_URL= os.environ.get('BROKER_URL', 'redis://localhost:6379/0')
RESULT_BACKEND= os.environ.get('RESULT_BACKEND', 'redis://localhost:6379/1')