# API Testing Documentation

## Overview
This directory contains comprehensive test cases for all API endpoints in the backend application.

## Test Structure

### Test Files
- `test_auth_api.py` - Authentication & Authorization endpoints
- `test_garage_api.py` - Garage CRUD operations
- `test_hospital_api.py` - Hospital CRUD operations
- `test_display_api.py` - Display/Dashboard endpoints
- `test_faq_api.py` - FAQ management endpoints
- `test_escalations_api.py` - Escalation/Support ticket endpoints

### Configuration
- `conftest.py` - Pytest fixtures and test configuration
- `pytest.ini` - Pytest settings

## Running Tests

### Install Test Dependencies
```bash
pip install -r requirements-test.txt
```

### Run All Tests
```bash
pytest
```

### Run Specific Test File
```bash
pytest tests/test_auth_api.py
```

### Run Specific Test
```bash
pytest tests/test_auth_api.py::TestAuthAPI::test_login_success
```

### Run with Coverage
```bash
pytest --cov=backend --cov-report=html
```

### Run with Verbose Output
```bash
pytest -v
```

### Run Tests Matching Pattern
```bash
pytest -k "create"  # Runs all tests with 'create' in name
```

## Test Case Format

Each test follows this structure:

```python
def test_<endpoint>_<scenario>(self, client, auth_headers_admin):
    """
    API: <HTTP_METHOD> <endpoint_path>
    Input: <description of input>
    Expected: <expected output>
    """
    # Test implementation
    assert response.status_code == <expected_code>
```

## Test Categories

### 1. Success Cases
- Valid inputs with correct authentication
- Expected successful responses

### 2. Validation Errors
- Missing required fields
- Invalid data types
- Out-of-range values

### 3. Authentication/Authorization
- Missing tokens
- Invalid tokens
- Wrong role permissions

### 4. Not Found Errors
- Non-existent resource IDs
- Deleted resources

### 5. Conflict Errors
- Duplicate entries
- Foreign key violations

## Fixtures Available

### Client Fixtures
- `client` - Test client for making requests
- `app` - Flask application instance

### Authentication Fixtures
- `admin_token` - JWT token for admin user
- `customer_token` - JWT token for customer user
- `user_token` - JWT token for regular user
- `auth_headers_admin` - Authorization header for admin
- `auth_headers_customer` - Authorization header for customer
- `auth_headers_user` - Authorization header for user

### Database Fixtures
- `reset_db` - Automatically resets database between tests

## Test Users

Three test users are automatically created:
1. **Admin**: admin@test.com / admin123
2. **Customer**: customer@test.com / customer123
3. **User**: user@test.com / user123

## Generating Test Report

### HTML Report
```bash
pytest --html=report.html --self-contained-html
```

### Coverage Report
```bash
pytest --cov=backend --cov-report=term-missing
pytest --cov=backend --cov-report=html
# Open htmlcov/index.html
```

## Best Practices

1. **Test Isolation**: Each test should be independent
2. **Clear Naming**: Use descriptive test names
3. **Documentation**: Include API, Input, Expected in docstring
4. **Assertions**: Use specific assertions
5. **Cleanup**: Use fixtures for setup/teardown

## Example Test Case

```python
def test_create_garage_success(self, client, auth_headers_admin):
    """
    API: POST /api/garage/
    Input: Valid garage data with admin authentication
    Expected: 201 status, garage created with ID
    """
    payload = {
        "garage_name": "Test Garage",
        "garage_city": "Mumbai"
    }
    
    response = client.post(
        '/api/garage/',
        data=json.dumps(payload),
        content_type='application/json',
        headers=auth_headers_admin
    )
    
    # Actual Output
    assert response.status_code == 201
    data = response.get_json()
    assert data['garage_name'] == payload['garage_name']
    assert 'garage_id' in data
    
    # Result: Success
```

## Creating PDF Documentation

To generate PDF documentation with test results:

1. Run tests and capture output:
```bash
pytest --verbose > test_results.txt
```

2. Generate coverage report:
```bash
pytest --cov=backend --cov-report=html
```

3. Take screenshots of:
   - Test execution output
   - Coverage report
   - Individual test results
   - Failed tests (if any)

4. Create PDF with:
   - Test case table (API, Input, Expected, Actual, Result)
   - Screenshots of test execution
   - Code snippets of pytest files
   - Coverage statistics
