from flask import current_app
from flask_mail import Message, Mail

mail = Mail()


def init_mail(app):
    mail.init_app(app)


def send_payment_reminder(invoice, client, user):
    """Send a payment reminder email to the client."""
    if not client.email:
        raise ValueError("Client does not have an email address.")

    if not current_app.config.get('MAIL_USERNAME'):
        raise ValueError("Email not configured. Please set MAIL_USERNAME and MAIL_PASSWORD in .env")

    msg = Message(
        subject=f"Payment Reminder: Invoice {invoice.invoice_number}",
        recipients=[client.email],
        sender=current_app.config.get('MAIL_DEFAULT_SENDER')
    )

    msg.body = f"""
Dear {client.name},

This is a friendly reminder that invoice {invoice.invoice_number} from {user.business_name or 'us'} is due.

Invoice Details:
- Invoice Number: {invoice.invoice_number}
- Invoice Date: {invoice.invoice_date.strftime('%d %b %Y')}
- Due Date: {invoice.due_date.strftime('%d %b %Y')}
- Amount Due: {user.currency_symbol or '₹'} {invoice.total:,.2f}

Please make the payment at your earliest convenience.

Thank you for your business.

Best regards,
{user.business_name or 'Your Business'}
{user.business_email or ''}
"""

    mail.send(msg)
    return True