"""
Pytest configuration and fixtures for API testing.
"""
import pytest
import os
from backend.app import create_app
from backend.models import db, User
from werkzeug.security import generate_password_hash
from flask_jwt_extended import create_access_token

@pytest.fixture(scope='session')
def app():
    """Create and configure a test Flask application instance."""
    os.environ['FLASK_ENV'] = 'testing'
    app = create_app()
    
    # Override config for testing
    app.config.update({
        'TESTING': True,
        'SQLALCHEMY_DATABASE_URI': 'sqlite:///:memory:',  # Use in-memory database
        'JWT_SECRET_KEY': 'test-secret-key',
        'SQLALCHEMY_TRACK_MODIFICATIONS': False,
    })
    
    # Create tables
    with app.app_context():
        db.create_all()
        
        # Create test users with different roles
        admin_user = User(
            role='admin',
            name='Admin User',
            email='admin@test.com',
            password=generate_password_hash('admin123')
        )
        customer_user = User(
            role='customer',
            name='Customer User',
            email='customer@test.com',
            password=generate_password_hash('customer123')
        )
        regular_user = User(
            role='user',
            name='Regular User',
            email='user@test.com',
            password=generate_password_hash('user123')
        )
        
        db.session.add_all([admin_user, customer_user, regular_user])
        db.session.commit()
    
    yield app
    
    # Cleanup
    with app.app_context():
        db.drop_all()

@pytest.fixture
def client(app):
    """Create a test client."""
    return app.test_client()

@pytest.fixture
def runner(app):
    """Create a test CLI runner."""
    return app.test_cli_runner()

@pytest.fixture
def admin_token(app):
    """Generate JWT token for admin user."""
    with app.app_context():
        admin = User.query.filter_by(email='admin@test.com').first()
        token = create_access_token(identity=str(admin.user_id), additional_claims={'role': 'admin'})
        return token

@pytest.fixture
def customer_token(app):
    """Generate JWT token for customer user."""
    with app.app_context():
        customer = User.query.filter_by(email='customer@test.com').first()
        token = create_access_token(identity=str(customer.user_id), additional_claims={'role': 'customer'})
        return token

@pytest.fixture
def user_token(app):
    """Generate JWT token for regular user."""
    with app.app_context():
        user = User.query.filter_by(email='user@test.com').first()
        token = create_access_token(identity=str(user.user_id), additional_claims={'role': 'user'})
        return token

@pytest.fixture
def auth_headers_admin(admin_token):
    """Generate authorization headers for admin."""
    return {'Authorization': f'Bearer {admin_token}'}

@pytest.fixture
def auth_headers_customer(customer_token):
    """Generate authorization headers for customer."""
    return {'Authorization': f'Bearer {customer_token}'}

@pytest.fixture
def auth_headers_user(user_token):
    """Generate authorization headers for user."""
    return {'Authorization': f'Bearer {user_token}'}

@pytest.fixture(autouse=True)
def reset_db(app):
    """Reset database between tests."""
    with app.app_context():
        # Don't delete users, just transactions and related data
        from backend.models import Transaction, FetchedDetails, MotorFetchedData, HealthFetchedData
        from backend.models import Escalation, Garage, Hospital, AnalyticsSnapshot, FAQ
        
        # Delete in order to respect foreign keys
        MotorFetchedData.query.delete()
        HealthFetchedData.query.delete()
        FetchedDetails.query.delete()
        Transaction.query.delete()
        Escalation.query.delete()
        Garage.query.delete()
        Hospital.query.delete()
        AnalyticsSnapshot.query.delete()
        FAQ.query.delete()
        
        db.session.commit()
    
    yield
