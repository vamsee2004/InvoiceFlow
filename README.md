# InvoiceFlow - Professional Invoice & Payment Tracker

> **A complete, production-ready Python Flask invoicing application for freelancers and small businesses.** Create professional PDF invoices, track payments, manage clients, and send automated email reminders — all in one simple dashboard.

---

## 🎯 Perfect for Selling Online

InvoiceFlow is a complete SaaS-ready product you can sell to freelancers, consultants, agencies, and small business owners who need simple invoicing without complex enterprise software.

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| 📄 **PDF Invoice Generation** | Professional, branded PDF invoices with tax/GST calculations |
| 👥 **Client Management** | Add, edit, and manage client details (name, email, phone, address, GST) |
| 💰 **Payment Tracking** | Track pending, paid, and overdue invoices. Record partial payments |
| 📊 **Dashboard Analytics** | Total invoiced, paid, pending, and expenses at a glance |
| 🧾 **Expense Tracking** | Track business expenses by category |
| 📧 **Email Reminders** | Automatically send payment reminder emails to clients |
| 📱 **Responsive Design** | Mobile-friendly Bootstrap 5 interface |
| 🔐 **User Authentication** | Secure login/register with Flask-Login |
| 💱 **Multi-Currency Support** | Configure your preferred currency symbol |
| 🧮 **Tax/GST Calculation** | Configurable tax rates with automatic calculation |

---

## 🚀 Quick Start

### 1. Clone the Repository
```bash
git clone https://github.com/vamsee2004/InvoiceFlow.git
cd InvoiceFlow
```

### 2. Install Dependencies
```bash
pip install -r requirements.txt
```

### 3. Set Up Environment
```bash
cp .env.example .env
# Edit .env with your secret key and email credentials
```

### 4. Initialize Database
```bash
python -c "from app import db; db.create_all()"
```

### 5. Run the Application
```bash
python app.py
```
Visit: **http://localhost:5000**

---

## 📸 Screenshots

*(Add your screenshots here to make your listing more appealing)*

- Dashboard with revenue overview
- Create invoice with item preview
- Professional PDF invoice output
- Client management page

---

## 💰 How to Sell This

### Option 1: One-Time Software License
**Price:** ₹2,999 – ₹9,999 per customer  
Give them the code, install it on their system. Best for local businesses.

### Option 2: Monthly SaaS Subscription
**Price:** ₹499 – ₹1,499 per month per user  
Host on Railway.app, Render.com, or PythonAnywhere. Recurring passive income.

### Option 3: Freelance Implementation Service
**Price:** ₹10,000 – ₹25,000 per setup  
Customize and deploy InvoiceFlow for clients.

---

## 🛠 Deployment

| Platform | Cost | Best For |
|----------|------|----------|
| Railway.app | Free / $5/mo | Easy Flask deployment |
| Render.com | Free / $7/mo | Web services |
| PythonAnywhere | Free / $5/mo | Python-specific hosting |
| Heroku | $7/mo | Reliable, easy |

---

## 📋 Project Structure

```
InvoiceFlow/
├── app.py                 # Main Flask application
├── config.py              # Configuration settings
├── models.py              # Database models
├── requirements.txt       # Python dependencies
├── Procfile               # Deployment config
├── .env.example           # Environment variables template
├── README.md              # This file
├── SELLING_GUIDE.md       # How to sell this project
├── LICENSE                # MIT License
├── instance/              # SQLite database folder
├── static/                # CSS, JS
│   ├── css/style.css
│   └── js/main.js
└── templates/             # HTML templates
    ├── base.html
    ├── index.html
    ├── dashboard.html
    ├── clients.html
    ├── invoices.html
    ├── create_invoice.html
    ├── view_invoice.html
    ├── record_payment.html
    ├── expenses.html
    └── settings.html
└── utils/
    ├── __init__.py
    ├── pdf_generator.py   # PDF invoice generation
    └── email_sender.py    # Email reminder system
```

---

## ⚙️ Environment Variables

Create a `.env` file based on `.env.example`:

```env
SECRET_KEY=your-random-secret-key
DATABASE_URL=sqlite:///invoiceflow.db
MAIL_SERVER=smtp.gmail.com
MAIL_PORT=587
MAIL_USE_TLS=true
MAIL_USERNAME=your-email@gmail.com
MAIL_PASSWORD=your-app-password
MAIL_DEFAULT_SENDER=your-email@gmail.com
CURRENCY_SYMBOL=₹
DEFAULT_TAX_RATE=0.18
```

---

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 📞 Support

For customization, deployment help, or bulk licensing, open an issue or contact the repository owner.

**Built with Python, Flask, SQLite, ReportLab, and Bootstrap 5**
---

## 🧩 React interface

The screens are React (source in `frontend/src`). Flask still handles routes, forms and the database; each template passes its page data to React.

The built files in `static/app/` are committed, so deploying needs only Python. After editing anything in `frontend/src`, rebuild and commit:

```bash
cd frontend
npm install
npm run build
```
