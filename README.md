# HealthBite AI Management System

**Version:** 2.0  
**Status:** Production Ready  

A complete, role-aware web application that recommends **medically safe meals** using a hybrid Rule + ML engine. It seamlessly manages orders, inventory, and payments while providing admin analytics, explainability, and a health-aware NLP chatbot.

---

## 🚀 Key Features

### 🥗 For Users (Employees/Students)
- **AI-Personalized Menu**: Hybrid Rule+ML engine filters meals based on your unique health profile (Diabetes, BP, etc.).
- **Health Dashboard**: Track calorie trends, macro distribution, and disease risk scores over time.
- **Smart Checkout**: 4-step wizard with real-time nutrition validation and wallet/UPI payments.
- **AI Assistant**: Natural language chatbot to ask "Is this safe for me?" or "Show me low-sugar snacks".
- **Live Order Tracking**: Real-time status updates from "Preparing" to "Ready".

### 🛡️ For Admins (Canteen Staff)
- **Operations Dashboard**: Monitor daily revenue, active orders, and low-stock alerts.
- **Inventory Management**: Track stock levels, suppliers, and expiry dates.
- **Food Management**: CRUD operations for menu items with detailed nutritional tagging.
- **System Intelligence**: Trigger ML retraining and view model accuracy metrics.

---

## 🛠️ Technology Stack

- **Frontend**: HTML5, Vanilla JS, Tailwind CSS, Glassmorphism UI
- **Backend**: Python (Flask)
- **Database**: SQLite (Development) / PostgreSQL (Production)
- **AI/ML**: Scikit-Learn (RandomForest), TF-IDF (Chatbot), Rule Engine
- **Auth**: JWT (JSON Web Tokens) with Role-Based Access Control (RBAC)

---

## ⚡ Quick Start

### Prerequisites
- Python 3.10+
- Node.js (optional, for Tailwind watch)

### Installation
1. **Clone the repository**
   ```bash
   git clone https://github.com/your-org/healthbite.git
   cd healthbite
   ```

2. **Setup Virtual Environment**
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```

3. **Install Dependencies**
   ```bash
   pip install -r requirements.txt
   ```

4. **Initialize Database**
   ```bash
   python run.py
   # The app auto-initializes the DB on first run if configured
   ```

### Running the Application
```bash
python run.py
```
Access the application at `http://localhost:5000`.

---

## 👤 Default Credentials

| Role | Email | Password |
|------|-------|----------|
| **Admin** | `admin@stitch.com` | `admin123` |
| **User** | Register a new account | - |

---

## 📂 Project Structure

```
healthbite/
├── app/
│   ├── auth/           # Authentication routes (Login/Register/JWT)
│   ├── models/         # Database models (User, Food, Order, HealthProfile)
│   ├── routes/         # API endpoints (Orders, Menu, Analytics)
│   ├── services/       # Business logic (Recommendation, Risk Engine)
│   └── utils/          # Helpers (Decorators, Formatters)
├── frontend/
│   ├── css/            # Modern Glassmorphism CSS (Tailwind + Custom)
│   ├── js/             # Client-side logic (API, Charts, Interaction)
│   └── pages/          # HTML Templates (9 Ported Pages)
├── instance/           # SQLite Database
├── requirements.txt    # Python dependencies
└── run.py              # Application entry point
```

---

## 🧪 Verification
The system includes a suite of verified pages:
- **Login**: `pages/login.html`
- **Dashboard**: `pages/dashboard.html`
- **Menu**: `pages/full-menu.html`
- **Checkout**: `pages/checkout.html`
- **Analytics**: `pages/health-analytics.html`
- **Admin**: `pages/admin-dashboard.html`

---

**© 2026 HealthBite AI Management Systems**
