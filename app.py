from flask import Flask, render_template, redirect, url_for, flash, request, send_file, jsonify
from flask_sqlalchemy import SQLAlchemy
from flask_login import LoginManager, UserMixin, login_user, logout_user, login_required, current_user
from flask_wtf import FlaskForm
from wtforms import StringField, PasswordField, SubmitField, BooleanField, DecimalField, DateField, TextAreaField, SelectField, IntegerField
from wtforms.validators import DataRequired, Email, Length, EqualTo, NumberRange
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime, date, timedelta
import os
import io
import razorpay

from config import Config
from utils.pdf_generator import generate_invoice_pdf
from utils.email_sender import init_mail, send_payment_reminder
from ui import init_ui

app = Flask(__name__)
app.config.from_object(Config)

# Razorpay Client Setup
razorpay_client = razorpay.Client(auth=(os.environ.get('RAZORPAY_KEY_ID', 'test_key'), os.environ.get('RAZORPAY_KEY_SECRET', 'test_secret')))

db = SQLAlchemy(app)
login_manager = LoginManager(app)
login_manager.login_view = 'login'
init_mail(app)
init_ui(app)
login_manager.login_message = 'Please log in to access this page.'
login_manager.login_message_category = 'warning'

from models import User, Client, Invoice, InvoiceItem, Payment, Expense


@login_manager.user_loader
def load_user(user_id):
    return User.query.get(int(user_id))


# ==================== FORMS ====================

class RegistrationForm(FlaskForm):
    username = StringField('Username', validators=[DataRequired(), Length(min=3, max=20)])
    email = StringField('Email', validators=[DataRequired(), Email()])
    password = PasswordField('Password', validators=[DataRequired(), Length(min=6)])
    confirm_password = PasswordField('Confirm Password', validators=[DataRequired(), EqualTo('password')])
    business_name = StringField('Business Name')
    submit = SubmitField('Register')


class LoginForm(FlaskForm):
    email = StringField('Email', validators=[DataRequired(), Email()])
    password = PasswordField('Password', validators=[DataRequired()])
    remember = BooleanField('Remember Me')
    submit = SubmitField('Login')


class ClientForm(FlaskForm):
    name = StringField('Client Name', validators=[DataRequired()])
    email = StringField('Email', validators=[Email()])
    phone = StringField('Phone')
    address = TextAreaField('Address')
    gst_number = StringField('GST Number')
    submit = SubmitField('Save Client')


class InvoiceItemForm(FlaskForm):
    description = StringField('Description', validators=[DataRequired()])
    quantity = DecimalField('Quantity', validators=[DataRequired(), NumberRange(min=0)], default=1)
    rate = DecimalField('Rate', validators=[DataRequired(), NumberRange(min=0)], default=0)
    submit = SubmitField('Add Item')


class InvoiceForm(FlaskForm):
    client_id = SelectField('Client', coerce=int, validators=[DataRequired()])
    invoice_date = DateField('Invoice Date', validators=[DataRequired()], default=date.today)
    due_date = DateField('Due Date', validators=[DataRequired()], default=lambda: date.today() + timedelta(days=15))
    tax_rate = DecimalField('Tax Rate (%)', validators=[DataRequired(), NumberRange(min=0, max=100)], default=18)
    notes = TextAreaField('Notes')
    submit = SubmitField('Create Invoice')


class PaymentForm(FlaskForm):
    amount = DecimalField('Amount', validators=[DataRequired(), NumberRange(min=0)])
    payment_date = DateField('Payment Date', validators=[DataRequired()], default=date.today)
    payment_method = SelectField('Payment Method', choices=[
        ('bank_transfer', 'Bank Transfer'),
        ('upi', 'UPI'),
        ('cash', 'Cash'),
        ('cheque', 'Cheque'),
        ('card', 'Credit/Debit Card'),
        ('paypal', 'PayPal'),
        ('other', 'Other')
    ])
    transaction_id = StringField('Transaction ID')
    notes = TextAreaField('Notes')
    submit = SubmitField('Record Payment')


class ExpenseForm(FlaskForm):
    title = StringField('Expense Title', validators=[DataRequired()])
    amount = DecimalField('Amount', validators=[DataRequired(), NumberRange(min=0)])
    category = SelectField('Category', choices=[
        ('office', 'Office Supplies'),
        ('software', 'Software & Subscriptions'),
        ('marketing', 'Marketing'),
        ('travel', 'Travel'),
        ('utilities', 'Utilities'),
        ('other', 'Other')
    ])
    expense_date = DateField('Expense Date', validators=[DataRequired()], default=date.today)
    notes = TextAreaField('Notes')
    submit = SubmitField('Add Expense')


class SettingsForm(FlaskForm):
    business_name = StringField('Business Name')
    business_address = TextAreaField('Business Address')
    business_phone = StringField('Business Phone')
    business_email = StringField('Business Email')
    gst_number = StringField('GST Number')
    currency_symbol = StringField('Currency Symbol', default='₹')
    submit = SubmitField('Update Settings')


# ==================== ROUTES ====================

@app.route('/')
def index():
    if current_user.is_authenticated:
        return redirect(url_for('dashboard'))
    return render_template('index.html')


@app.route('/register', methods=['GET', 'POST'])
def register():
    if current_user.is_authenticated:
        return redirect(url_for('dashboard'))
    form = RegistrationForm()
    if form.validate_on_submit():
        if User.query.filter_by(email=form.email.data).first():
            flash('Email already registered. Please log in instead.', 'danger')
            return redirect(url_for('login'))
        if User.query.filter_by(username=form.username.data).first():
            flash('Username already taken. Please choose another.', 'danger')
            return redirect(url_for('register'))
        user = User(
            username=form.username.data,
            email=form.email.data,
            password_hash=generate_password_hash(form.password.data),
            business_name=form.business_name.data
        )
        db.session.add(user)
        db.session.commit()
        flash('Account created successfully! Please log in.', 'success')
        return redirect(url_for('login'))
    return render_template('register.html', form=form)


@app.route('/login', methods=['GET', 'POST'])
def login():
    if current_user.is_authenticated:
        return redirect(url_for('dashboard'))
    form = LoginForm()
    if form.validate_on_submit():
        user = User.query.filter_by(email=form.email.data).first()
        if user and check_password_hash(user.password_hash, form.password.data):
            login_user(user, remember=form.remember.data)
            next_page = request.args.get('next')
            flash('Welcome back!', 'success')
            return redirect(next_page or url_for('dashboard'))
        flash('Invalid email or password.', 'danger')
    return render_template('login.html', form=form)


@app.route('/logout')
@login_required
def logout():
    logout_user()
    flash('You have been logged out.', 'info')
    return redirect(url_for('index'))


@app.route('/dashboard')
@login_required
def dashboard():
    invoices = Invoice.query.filter_by(user_id=current_user.id).all()
    clients = Client.query.filter_by(user_id=current_user.id).all()
    expenses = Expense.query.filter_by(user_id=current_user.id).all()

    total_invoiced = sum(inv.total for inv in invoices)
    total_paid = sum(sum(p.amount for p in inv.payments) for inv in invoices)
    total_pending = total_invoiced - total_paid
    total_expenses = sum(exp.amount for exp in expenses)

    overdue_invoices = [inv for inv in invoices if inv.status == 'overdue' or (inv.status == 'pending' and inv.due_date < date.today())]
    recent_invoices = sorted(invoices, key=lambda x: x.created_at, reverse=True)[:5]

    # Auto-update overdue status
    for inv in invoices:
        if inv.status == 'pending' and inv.due_date < date.today():
            inv.status = 'overdue'
    db.session.commit()

    return render_template('dashboard.html',
                           invoices=invoices,
                           clients=clients,
                           total_invoiced=total_invoiced,
                           total_paid=total_paid,
                           total_pending=total_pending,
                           total_expenses=total_expenses,
                           overdue_invoices=overdue_invoices,
                           recent_invoices=recent_invoices)


@app.route('/clients', methods=['GET', 'POST'])
@login_required
def clients():
    form = ClientForm()
    if form.validate_on_submit():
        client = Client(
            user_id=current_user.id,
            name=form.name.data,
            email=form.email.data,
            phone=form.phone.data,
            address=form.address.data,
            gst_number=form.gst_number.data
        )
        db.session.add(client)
        db.session.commit()
        flash('Client added successfully!', 'success')
        return redirect(url_for('clients'))
    client_list = Client.query.filter_by(user_id=current_user.id).all()
    return render_template('clients.html', form=form, clients=client_list)


@app.route('/clients/<int:client_id>/delete', methods=['POST'])
@login_required
def delete_client(client_id):
    client = Client.query.filter_by(id=client_id, user_id=current_user.id).first_or_404()
    db.session.delete(client)
    db.session.commit()
    flash('Client deleted successfully.', 'success')
    return redirect(url_for('clients'))


@app.route('/invoices', methods=['GET'])
@login_required
def invoices():
    invoice_list = Invoice.query.filter_by(user_id=current_user.id).order_by(Invoice.created_at.desc()).all()
    return render_template('invoices.html', invoices=invoice_list)


@app.route('/invoices/create', methods=['GET', 'POST'])
@login_required
def create_invoice():
    form = InvoiceForm()
    form.client_id.choices = [(c.id, c.name) for c in Client.query.filter_by(user_id=current_user.id).all()]

    if not form.client_id.choices:
        flash('Please add a client before creating an invoice.', 'warning')
        return redirect(url_for('clients'))

    items = []
    subtotal = 0.0

    if request.method == 'POST':
        # Collect items from form
        descriptions = request.form.getlist('item_description[]')
        quantities = request.form.getlist('item_quantity[]')
        rates = request.form.getlist('item_rate[]')

        for desc, qty, rate in zip(descriptions, quantities, rates):
            if desc.strip():
                q = float(qty) if qty else 0
                r = float(rate) if rate else 0
                amt = q * r
                items.append({'description': desc, 'quantity': q, 'rate': r, 'amount': amt})
                subtotal += amt

        tax_rate = float(form.tax_rate.data) / 100
        tax_amount = subtotal * tax_rate
        total = subtotal + tax_amount

        if 'save_draft' in request.form:
            flash('Invoice saved as draft.', 'info')
            return render_template('create_invoice.html', form=form, items=items,
                                   subtotal=subtotal, tax_amount=tax_amount, total=total)

        if 'create_invoice' in request.form and items:
            # Generate invoice number
            last_inv = Invoice.query.filter_by(user_id=current_user.id).order_by(Invoice.id.desc()).first()
            inv_num = f"INV-{datetime.now().strftime('%Y%m%d')}-{(last_inv.id + 1) if last_inv else 1:03d}"

            invoice = Invoice(
                user_id=current_user.id,
                client_id=form.client_id.data,
                invoice_number=inv_num,
                invoice_date=form.invoice_date.data,
                due_date=form.due_date.data,
                tax_rate=tax_rate,
                tax_amount=tax_amount,
                subtotal=subtotal,
                total=total,
                notes=form.notes.data,
                status='pending'
            )
            db.session.add(invoice)
            db.session.flush()

            for item in items:
                inv_item = InvoiceItem(
                    invoice_id=invoice.id,
                    description=item['description'],
                    quantity=item['quantity'],
                    rate=item['rate'],
                    amount=item['amount']
                )
                db.session.add(inv_item)

            db.session.commit()
            flash(f'Invoice {inv_num} created successfully!', 'success')
            return redirect(url_for('view_invoice', invoice_id=invoice.id))

    return render_template('create_invoice.html', form=form, items=items,
                           subtotal=subtotal, tax_amount=0.0, total=0.0)


@app.route('/invoices/<int:invoice_id>')
@login_required
def view_invoice(invoice_id):
    invoice = Invoice.query.filter_by(id=invoice_id, user_id=current_user.id).first_or_404()
    return render_template('view_invoice.html', invoice=invoice)


@app.route('/invoices/<int:invoice_id>/pdf')
@login_required
def download_pdf(invoice_id):
    invoice = Invoice.query.filter_by(id=invoice_id, user_id=current_user.id).first_or_404()
    pdf_buffer = generate_invoice_pdf(invoice, request.args.get('template', 'classic'))
    return send_file(
        pdf_buffer,
        mimetype='application/pdf',
        as_attachment=True,
        download_name=f"invoice_{invoice.invoice_number}.pdf"
    )


@app.route('/invoices/<int:invoice_id>/send-reminder')
@login_required
def send_reminder(invoice_id):
    invoice = Invoice.query.filter_by(id=invoice_id, user_id=current_user.id).first_or_404()
    client = Client.query.get(invoice.client_id)
    try:
        send_payment_reminder(invoice, client, current_user)
        flash('Payment reminder email sent!', 'success')
    except Exception as e:
        flash(f'Failed to send email: {str(e)}', 'danger')
    return redirect(url_for('view_invoice', invoice_id=invoice_id))


@app.route('/invoices/<int:invoice_id>/payment', methods=['GET', 'POST'])
@login_required
def record_payment(invoice_id):
    invoice = Invoice.query.filter_by(id=invoice_id, user_id=current_user.id).first_or_404()
    form = PaymentForm()
    if form.validate_on_submit():
        # Read earlier payments before adding the new one, so it isn't counted twice.
        already_paid = sum(p.amount for p in invoice.payments)
        payment = Payment(
            invoice_id=invoice.id,
            amount=form.amount.data,
            payment_date=form.payment_date.data,
            payment_method=form.payment_method.data,
            transaction_id=form.transaction_id.data,
            notes=form.notes.data
        )
        db.session.add(payment)

        total_paid = already_paid + float(form.amount.data)
        if total_paid >= invoice.total - 0.005:
            invoice.status = 'paid'
        db.session.commit()
        flash('Payment recorded successfully!', 'success')
        return redirect(url_for('view_invoice', invoice_id=invoice.id))
    return render_template('record_payment.html', form=form, invoice=invoice)


@app.route('/invoices/<int:invoice_id>/delete', methods=['POST'])
@login_required
def delete_invoice(invoice_id):
    invoice = Invoice.query.filter_by(id=invoice_id, user_id=current_user.id).first_or_404()
    db.session.delete(invoice)
    db.session.commit()
    flash('Invoice deleted successfully.', 'success')
    return redirect(url_for('invoices'))


@app.route('/expenses', methods=['GET', 'POST'])
@login_required
def expenses():
    form = ExpenseForm()
    if form.validate_on_submit():
        expense = Expense(
            user_id=current_user.id,
            title=form.title.data,
            amount=form.amount.data,
            category=form.category.data,
            expense_date=form.expense_date.data,
            notes=form.notes.data
        )
        db.session.add(expense)
        db.session.commit()
        flash('Expense added successfully!', 'success')
        return redirect(url_for('expenses'))
    expense_list = Expense.query.filter_by(user_id=current_user.id).order_by(Expense.expense_date.desc()).all()
    total_expenses = sum(e.amount for e in expense_list)
    return render_template('expenses.html', form=form, expenses=expense_list, total_expenses=total_expenses)


@app.route('/settings', methods=['GET', 'POST'])
@login_required
def settings():
    form = SettingsForm(obj=current_user)
    if form.validate_on_submit():
        current_user.business_name = form.business_name.data
        current_user.business_address = form.business_address.data
        current_user.business_phone = form.business_phone.data
        current_user.business_email = form.business_email.data
        current_user.gst_number = form.gst_number.data
        current_user.currency_symbol = form.currency_symbol.data
        db.session.commit()
        flash('Settings updated successfully!', 'success')
        return redirect(url_for('settings'))
    return render_template('settings.html', form=form)


@app.route('/subscribe', methods=['GET', 'POST'])
@login_required
def subscribe():
    amount = 49900  # Amount in paise (499 * 100)
    currency = 'INR'
    notes = {'email': current_user.email, 'plan': 'Pro'}

    # Create Order
    razorpay_order = razorpay_client.order.create({
        'amount': amount,
        'currency': currency,
        'notes': notes,
        'payment_capture': '1'
    })

    order_id = razorpay_order['id']

    return render_template('subscribe.html',
                           order_id=order_id,
                           amount=amount,
                           key_id=os.environ.get('RAZORPAY_KEY_ID', 'test_key'),
                           business_name="InvoiceFlow Pro")


@app.route('/payment/callback', methods=['POST'])
def payment_callback():
    # Verification of payment signature
    params_dict = {
        'razorpay_order_id': request.form.get('razorpay_order_id'),
        'razorpay_payment_id': request.form.get('razorpay_payment_id'),
        'razorpay_signature': request.form.get('razorpay_signature')
    }

    try:
        razorpay_client.utility.verify_payment_signature(params_dict)
        flash('Subscription successful! Welcome to Pro.', 'success')
        return redirect(url_for('dashboard'))
    except:
        flash('Payment verification failed. Please try again.', 'danger')
        return redirect(url_for('subscribe'))


# ==================== INITIALIZE DATABASE ====================

with app.app_context():
    db.create_all()


if __name__ == '__main__':
    app.run(debug=True)