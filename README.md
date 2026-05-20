# SaralBima

SaralBima is a Generative AI-powered platform designed to simplify the complexity of general insurance documents by converting dense, complex policy wordings into clear, easy-to-understand summaries.

Using a multi-agent system, the platform extracts and explains critical policy details such as coverage scopes, exclusions, capping limits, claim processes, renewals, and special benefits. It improves customer comprehension, guides policyholders through claim filing processes, and provides contextual insights such as risk alerts and cross-sell recommendations. With support for multiple languages, SaralBima aims to promote transparency, accessibility, and financial literacy among policyholders.

---

## Key Use Cases

### 1. Primary Users (Policyholders & Prospective Buyers)
- **Policy Understanding**: Upload insurance policy PDFs (health or motor) to receive quick summaries of key details such as sum insured, inclusions, exclusions, vehicle details, or purchased add-ons.
- **Healthcare Accessibility**: Automatically identify and map nearby network hospitals based on location details specified in the policy document.
- **Claims Walkthrough**: View step-by-step visual flows demonstrating the health or motor claims process.
- **Multilingual Localization**: Access the platform and its generated summaries in preferred local languages (such as Hindi, Marathi, or Tamil).

### 2. Secondary Users (Insurance Agents, Support Teams, and Managers)
- **Agent Enablement**: Generate concise one-page policy summaries to help insurance professionals explain policy features and coverages clearly to clients during sales calls.
- **Operations and FAQ Tuning**: Centralize AI escalations and complaints into a database for analytics, helping support managers refine standard operating procedures and FAQs.
- **Competitive Analysis**: Automatically extract vehicle parameters from competitor policies to assist actuarial and pricing teams in refining premium pricing models.
- **Real-Time Analytics**: Monitor customer demographics, document upload frequencies, policy distributions, and engagement metrics via a daily analytics dashboard.
- **Cross-Selling Recommendations**: Analyze customer profiles and current coverages to automatically suggest relevant additional insurance products (e.g., personal accident, travel, or home insurance).

### 3. Tertiary Users (Administrators, Partners, and Researchers)
- **Access Control**: Manage fine-grained user roles and system access permissions to ensure patient and customer data privacy.
- **Workflow Automation**: Sync data updates seamlessly with external CRM systems via custom API integrations.
- **Policy Research**: Assess utility and impact metrics to evaluate consumer financial literacy improvements for regulatory reporting.

---

## Directory Structure

```text
group4-saral-bima-app/
├── backend/                   # Flask API Backend
│   ├── apis/                  # API blueprint endpoints and controllers
│   │   ├── auth_api.py        # Authentication & Registration
│   │   ├── display_api.py     # General display services
│   │   ├── escalations_api.py # Support escalation workflow
│   │   ├── faq_api.py         # Frequently Asked Questions retrieval
│   │   ├── garage_api.py      # Network garages information
│   │   ├── hospital_api.py    # Network hospitals information
│   │   ├── llm_api.py         # Multi-agent LLM analysis operations
│   │   ├── motorfetcheddata_api.py # Motor policy data extraction
│   │   ├── healthfetcheddata_api.py # Health policy data extraction
│   │   └── recommend_policy.py      # Policy cross-sell recommendations
│   │   └── __init__.py        # Blueprint router registrations
│   │
│   ├── tests/                 # Backend automated test suite
│   ├── app.py                 # Application initialization and Celery beat configuration
│   ├── config.py              # Application settings and configurations
│   ├── models.py              # SQLAlchemy database models
│   ├── rbac.py                # Role-Based Access Control decorator
│   ├── jwt_integration.py     # JWT token and blocklist handlers
│   ├── renewal_email.py       # SMTP wrapper and configurations
│   ├── celery_config.py       # Celery broker, backend, and beat schedule config
│   ├── celery_init.py         # Celery Flask application integration wrapper
│   ├── celery_tasks.py        # Celery asynchronous task definitions
│   ├── seed_data.py           # Initial database seeding module
│   └── requirements.txt       # Python package dependencies
│
├── frontend/                  # React & Vite Frontend
│   ├── src/
│   │   ├── assets/            # Static assets (images, logos)
│   │   ├── components/        # Reusable UI components
│   │   ├── i18n/              # Internationalization configuration (multilingual support)
│   │   ├── layout/            # Page layouts
│   │   ├── pages/             # View pages (dashboards, admin, login, etc.)
│   │   ├── routes/            # Application router configurations
│   │   ├── App.jsx            # Main app router component
│   │   ├── main.jsx           # App entry point mounting React
│   │   ├── index.css          # Core CSS stylesheet
│   │   └── App.css            # Local app stylesheet
│   │
│   ├── package.json           # Frontend dependencies and run scripts
│   ├── vite.config.js         # Vite configuration settings
│   └── eslint.config.js       # ESLint configurations
│
├── .env                       # Environment configuration secrets (git-ignored)
└── .gitignore                 # Version control file patterns to ignore
```

---

## Installation and Setup

### Prerequisites
Before setting up the project, make sure the following are installed:
- Python 3.10 or higher
- Node.js (v18.x or higher) and npm
- PostgreSQL database
- Redis (used as Celery message broker)
- MailHog (optional, for local email testing)

---

### Environment Setup

Create a `.env` file in the project root directory and define the following variables:

```env
DATABASE_URL=postgresql://<db_user>:<db_password>@localhost:5432/<db_name>
SECRET_KEY=<your_flask_secret_key>
JWT_SECRET_KEY=<your_jwt_secret_key>
MISTRAL_API_KEY=<your_mistral_ai_key_here>

# Optional configuration for local testing using MailHog
SMTP_SERVER_HOST=localhost
SMTP_SERVER_PORT=1025
SENDER_ADDRESS=saralbima@donotreply.in
SENDER_PASSWORD=
```

---

### Backend Installation

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Create a Python virtual environment:
   ```bash
   python -m venv venv
   ```

3. Activate the virtual environment:
   - **On Windows (PowerShell):**
     ```powershell
     .\venv\Scripts\Activate.ps1
     ```
   - **On macOS/Linux:**
     ```bash
     source venv/bin/activate
     ```

4. Install the required Python dependencies:
   ```bash
   pip install -r requirements.txt
   ```

5. Initialize the database schema and seed initial data:
   ```bash
   flask db init
   flask db migrate
   flask db upgrade
   flask create-db
   ```

---

### Frontend Installation

1. Navigate to the frontend directory:
   ```bash
   cd ../frontend
   ```

2. Install the frontend dependencies:
   ```bash
   npm install
   ```

---

## Running the Application

To run the complete system, you must start the backend API, the background workers, and the frontend server.

### 1. Start Redis Server
Celery requires Redis to be active. Start Redis using your system manager:
```bash
# On Linux/macOS
sudo systemctl start redis-server

# On Windows (if using WSL or native Redis)
redis-server
```

### 2. Run MailHog (Optional - For local email testing)
Start MailHog to capture outbound policy renewal notifications:
```bash
mailhog
```
- Web UI will be accessible at: `http://localhost:8025`

### 3. Run the Flask Backend
With the virtual environment activated in the `backend` directory, run:
```bash
python -m backend.app
```
Or use:
```bash
flask run
```
- The backend API server will listen on `http://127.0.0.1:5000`

### 4. Start Celery Background Workers
To execute background email sending and periodic notification routines, open two new terminal windows in the backend directory and run:

- **Start Worker Process:**
  ```bash
  celery -A backend.app.celery worker --loglevel=info
  ```

- **Start Beat Scheduler:**
  ```bash
  celery -A backend.app.celery beat --loglevel=info
  ```

### 5. Run the React Frontend
Navigate to the `frontend` directory and start the development server:
```bash
npm run dev
```
- The frontend will be accessible at: `http://localhost:5173`
- The login page can be visited directly at: `http://localhost:5173/login`

---

## Running Automated Tests

To verify backend endpoints and model structures, navigate to the `backend` folder and run the test suite:
```bash
pytest
```