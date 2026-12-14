# FinPilot AI — Your Personal CFO

FinPilot AI is an AI-powered personal finance management platform designed to help users track their finances, understand spending patterns, monitor budgets, manage financial goals, and receive personalized financial insights.

The platform combines financial analytics with an AI-powered assistant to make financial information easier to understand and act upon.

## Features

- **User Authentication:** Secure registration and login using password hashing and JWT authentication.
- **Transaction Management:** Track income and expenses.
- **Financial Analytics:** View total income, expenses, net cash flow, and savings rate.
- **Monthly Analytics:** Analyze income and expenses month by month.
- **Expense Analytics:** View spending breakdowns by category.
- **Budget Management:** Create budgets and monitor spending.
- **Financial Goals:** Set financial goals and record contributions.
- **Financial Insights:** Understand spending patterns, savings behavior, and financial status.
- **AI Financial Assistant:** Ask questions about your financial context and receive AI-generated responses.

## Technology Stack

| Component | Technology |
|---|---|
| Backend | Python, FastAPI |
| Database | PostgreSQL |
| ORM | SQLAlchemy |
| Authentication | JWT |
| Password Hashing | Argon2 |
| AI Integration | Groq API |
| Testing | Pytest |
| Database Environment | Docker |

## Database Architecture

FinPilot AI uses PostgreSQL as its relational database, with SQLAlchemy as the ORM for database operations.

## Authentication and Security

FinPilot AI implements multiple security measures to protect user accounts and financial information.

## Testing and Quality Assurance

FinPilot AI uses Pytest for automated backend testing.

### Running Tests

Navigate to the backend directory:

```powershell
cd backend
```

Activate the virtual environment:

```powershell
.\venv\Scripts\Activate.ps1
```

Run the complete test suite:

```powershell
python -m pytest -v
```

### Test Coverage Areas

The current automated test suite contains 28 passing tests covering:

- Application and database health endpoints.
- Authentication and authorization.
- Invalid, malformed, and expired JWT tokens.
- User registration and login validation.
- Duplicate registration handling.
- Transaction input validation.
- Database transaction rollback.
- Global exception handling.
- Protected endpoint access.

### Expected Result

```text
28 passed
```

The test suite should be rerun after backend changes to check for regressions.

### JWT Authentication

- Uses JSON Web Tokens (JWT) for authentication.
- Protected endpoints require a valid access token.
- Tokens are signed using the HS256 algorithm.
- Token expiration is configurable through `ACCESS_TOKEN_EXPIRE_MINUTES`.
- Expired, malformed, or invalid tokens are rejected.

### Password Security

- Passwords are hashed using Argon2.
- Plain-text passwords are not stored in the database.

### Rate Limiting

- Login requests are limited to 5 attempts per minute per client IP address.
- Excess requests receive an HTTP 429 response.

### CORS Configuration

The backend currently allows requests from:

- `http://localhost:5173`
- `http://127.0.0.1:5173`

Allowed methods include GET, POST, PUT, PATCH, DELETE, and OPTIONS.

### Error Handling

- Centralized exception handling.
- Safe error messages returned to API clients.
- Detailed exceptions recorded in application logs.
- Database transactions rolled back when applicable after failed writes.

### Environment Security

Sensitive configuration values are stored in environment variables.

Never commit `.env` files, JWT secrets, database passwords, or AI provider API keys to version control.

### Core Tables

**1. Users (`users`)**

Stores user account information.

- `id`: UUID primary key.
- `email`: Unique user email address.
- `password_hash`: Hashed password.
- `created_at`: Account creation timestamp.

**2. Transactions (`transactions`)**

Stores user income and expense records.

- `id`: UUID primary key.
- `user_id`: Foreign key referencing `users.id`.
- `transaction_date`: Date of transaction.
- `description`: Transaction description.
- `amount`: Transaction amount.
- `currency`: Currency code, default INR.
- `transaction_type`: Income or expense.
- `category`: Transaction category.
- `created_at`: Record creation timestamp.

**3. Budgets (`budgets`)**

Stores monthly spending limits by category.

- `id`: UUID primary key.
- `user_id`: Foreign key referencing `users.id`.
- `category`: Budget category.
- `monthly_limit`: Maximum planned spending.
- `month`: Budget month.

A unique constraint prevents duplicate budgets for the same user, category, and month.

**4. Financial Goals (`financial_goals`)**

Stores user-defined financial goals.

- `id`: UUID primary key.
- `user_id`: Foreign key referencing `users.id`.
- `goal_name`: Name of the financial goal.
- `target_amount`: Desired financial target.
- `current_amount`: Amount accumulated.
- `target_date`: Optional target completion date.
- `created_at`: Goal creation timestamp.

### Data Integrity

Database constraints enforce valid transaction types, non-negative transaction amounts, positive budget limits, unique monthly budgets, and valid financial goal amounts and names.

## Project Structure

```text
Finpilot/
│
├── backend/
│   ├── app/
│   │   ├── core/
│   │   ├── db/
│   │   ├── models/
│   │   ├── routers/
│   │   ├── schemas/
│   │   ├── services/
│   │   └── main.py
│   │
│   ├── tests/
│   ├── venv/
│   └── requirements.txt
│
├── .env.example
└── README.md
```

## Prerequisites

- Python 3.12
- PostgreSQL
- Docker Desktop
- Git (optional)

## Installation and Setup

### 1. Clone the repository

```bash
git clone <your-repository-url>
cd Finpilot
```

### 2. Create and activate a virtual environment

```powershell
cd backend
python -m venv venv
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\venv\Scripts\Activate.ps1
```

### 3. Install dependencies

```powershell
pip install -r requirements.txt
```

### 4. Configure environment variables

Create a `.env` file inside the backend directory using the provided `.env.example` as a reference.

Configure the following variables:

```env
APP_NAME=FinPilot AI
APP_ENV=development
DEBUG=false
ACCESS_TOKEN_EXPIRE_MINUTES=30

DATABASE_URL=postgresql://username:password@localhost:5432/finpilot_db

JWT_SECRET_KEY=your_secure_secret_key
GROQ_API_KEY=your_groq_api_key
```

Use your own credentials. Never commit `.env` or expose API keys.

### 5. Start PostgreSQL

Ensure your PostgreSQL database is running and accessible using the connection details configured in `DATABASE_URL`.

### 6. Start the FastAPI application

From the backend directory:

```powershell
python -m uvicorn app.main:app --reload
```

The application will be available at:

```text
http://127.0.0.1:8000
```

## API Documentation

FastAPI automatically generates interactive API documentation.

- Swagger UI: http://127.0.0.1:8000/docs
- ReDoc: http://127.0.0.1:8000/redoc

### Main API Routes

| Module | Endpoint | Method |
|---|---|---|
| Authentication | `/auth/register` | POST |
| Authentication | `/auth/login` | POST |
| Transactions | `/transactions/` | POST |
| Transactions | `/transactions/` | GET |
| Analytics | `/analytics/summary` | GET |
| Analytics | `/analytics/monthly` | GET |
| Expense Analytics | `/analytics/expenses/by-category` | GET |
| Budgets | `/budgets/` | GET / POST |
| Financial Goals | `/financial-goals/` | GET / POST |
| Insights | `/insights/summary` | GET |
| Insights | `/insights/spending-by-category` | GET |
| Insights | `/insights/income-vs-expenses` | GET |
| Insights | `/insights/savings-behavior` | GET |
| AI Assistant | `/ai/chat` | POST |
| Health | `/health` | GET |
| Database Health | `/health/db` | GET |

Protected endpoints require a valid JWT access token.

## Running Tests

From the backend directory, activate the virtual environment and run:

```powershell
python -m pytest -v
```

The current test suite contains 28 passing tests.

## Security and Reliability

- JWT-based authentication.
- Argon2 password hashing.
- Login rate limiting.
- CORS configuration.
- Database integrity constraints.
- Safe API error responses.
- Centralized application logging.
- Database connection health checks.
- Automated backend tests.

## Future Development

- React-based frontend.
- Interactive financial dashboards.
- Advanced financial visualizations.
- Enhanced AI-driven financial recommendations.
- Production deployment.
- Improved monitoring and observability.

## Project Status

Backend development has completed its initial production-readiness work, including automated tests, database integrity, security hardening, error handling, configuration, and logging.

Frontend development and full-stack integration are planned next.

---

FinPilot AI — Smarter Financial Decisions, Powered by AI.