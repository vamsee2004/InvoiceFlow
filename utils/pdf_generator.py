from io import BytesIO
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.enums import TA_RIGHT, TA_LEFT, TA_CENTER


# accent: titles and rules; band: heading background; band_text: heading text
THEMES = {
    'classic': {'accent': '#1a237e', 'band': '#1a237e', 'band_text': '#ffffff', 'grid': True},
    'modern': {'accent': '#0f766e', 'band': '#e6f4f2', 'band_text': '#0f766e', 'grid': False},
    'minimal': {'accent': '#111111', 'band': '#ffffff', 'band_text': '#111111', 'grid': False},
}


def generate_invoice_pdf(invoice, template='classic'):
    """Generate a professional PDF invoice and return a BytesIO buffer."""
    buffer = BytesIO()

    # Get user info from invoice relationship
    user = invoice.user
    client = invoice.client

    currency = user.currency_symbol or '₹'
    # The built-in PDF fonts have no rupee glyph (it prints as a black box).
    currency = currency.replace('₹', 'Rs.')

    theme = THEMES.get(template, THEMES['classic'])
    accent = colors.HexColor(theme['accent'])
    band = colors.HexColor(theme['band'])

    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=15 * mm,
        leftMargin=15 * mm,
        topMargin=15 * mm,
        bottomMargin=15 * mm,
        title=f"Invoice {invoice.invoice_number}",
        author=user.business_name or user.username
    )

    styles = getSampleStyleSheet()

    # Custom styles
    title_style = ParagraphStyle(
        'InvoiceTitle',
        parent=styles['Heading1'],
        fontSize=24,
        textColor=accent,
        alignment=TA_LEFT,
        spaceAfter=5
    )

    subtitle_style = ParagraphStyle(
        'InvoiceSubtitle',
        parent=styles['Normal'],
        fontSize=12,
        textColor=colors.HexColor('#555555'),
        alignment=TA_LEFT
    )

    heading_style = ParagraphStyle(
        'SectionHeading',
        parent=styles['Heading2'],
        fontSize=12,
        textColor=colors.HexColor(theme['band_text']),
        alignment=TA_LEFT,
        spaceAfter=6
    )

    normal_style = ParagraphStyle(
        'NormalCustom',
        parent=styles['Normal'],
        fontSize=9,
        leading=12
    )

    right_style = ParagraphStyle(
        'RightAlign',
        parent=styles['Normal'],
        fontSize=9,
        alignment=TA_RIGHT
    )

    story = []

    # ========== HEADER ==========
    header_data = [
        [
            Paragraph(f"<b>{user.business_name or 'My Business'}</b>", title_style),
            Paragraph("INVOICE", ParagraphStyle(
                'InvoiceLabel',
                parent=styles['Normal'],
                fontSize=16,
                textColor=accent,
                alignment=TA_RIGHT,
                fontName='Helvetica-Bold'
            ))
        ],
        [
            Paragraph(
                f"{user.business_address or ''}<br/>"
                f"Phone: {user.business_phone or ''} | Email: {user.business_email or ''}<br/>"
                f"GST: {user.gst_number or ''}",
                subtitle_style
            ),
            Paragraph(
                f"<b>Invoice #:</b> {invoice.invoice_number}<br/>"
                f"<b>Date:</b> {invoice.invoice_date.strftime('%d %b %Y')}<br/>"
                f"<b>Due Date:</b> {invoice.due_date.strftime('%d %b %Y')}<br/>"
                f"<b>Status:</b> <font color='#{'d32f2f' if invoice.status == 'overdue' else '2e7d32'}'>{invoice.status.upper()}</font>",
                right_style
            )
        ]
    ]

    header_table = Table(header_data, colWidths=[125 * mm, 55 * mm])
    header_table.setStyle(TableStyle([
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('LEFTPADDING', (0, 0), (-1, -1), 0),
        ('RIGHTPADDING', (0, 0), (-1, -1), 0),
        ('TOPPADDING', (0, 0), (-1, -1), 0),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 0),
        ('LINEBELOW', (0, 1), (-1, 1), 2, accent),
    ]))
    story.append(header_table)
    story.append(Spacer(1, 10))

    # ========== CLIENT INFO ==========
    client_data = [
        [Paragraph("BILL TO", heading_style), ""],
        [Paragraph(
            f"<b>{client.name}</b><br/>"
            f"{client.email or ''}<br/>"
            f"{client.phone or ''}<br/>"
            f"{client.address or ''}<br/>"
            f"GST: {client.gst_number or ''}",
            normal_style
        ), ""]
    ]

    client_table = Table(client_data, colWidths=[125 * mm, 55 * mm])
    client_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (0, 0), band),
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('LEFTPADDING', (0, 0), (-1, -1), 6),
        ('TOPPADDING', (0, 0), (-1, -1), 6),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
    ]))
    story.append(client_table)
    story.append(Spacer(1, 10))

    # ========== INVOICE ITEMS ==========
    item_data = [[
        Paragraph("Description", heading_style),
        Paragraph("Qty", ParagraphStyle('qty', parent=heading_style, alignment=TA_CENTER)),
        Paragraph("Rate", ParagraphStyle('rate', parent=heading_style, alignment=TA_RIGHT)),
        Paragraph("Amount", ParagraphStyle('amt', parent=heading_style, alignment=TA_RIGHT)),
    ]]

    for item in invoice.items:
        item_data.append([
            Paragraph(item.description, normal_style),
            Paragraph(str(item.quantity), ParagraphStyle('qty_cell', parent=normal_style, alignment=TA_CENTER)),
            Paragraph(f"{currency} {item.rate:,.2f}", ParagraphStyle('rate_cell', parent=normal_style, alignment=TA_RIGHT)),
            Paragraph(f"{currency} {item.amount:,.2f}", ParagraphStyle('amt_cell', parent=normal_style, alignment=TA_RIGHT)),
        ])

    item_data.append([
        Paragraph("<b>Subtotal</b>", normal_style),
        "", "",
        Paragraph(f"<b>{currency} {invoice.subtotal:,.2f}</b>", right_style)
    ])
    item_data.append([
        Paragraph(f"Tax ({invoice.tax_rate * 100:.0f}%)", normal_style),
        "", "",
        Paragraph(f"<b>{currency} {invoice.tax_amount:,.2f}</b>", right_style)
    ])
    item_data.append([
        Paragraph("<b>TOTAL</b>", ParagraphStyle('total_label', parent=normal_style, fontName='Helvetica-Bold', fontSize=11)),
        "", "",
        Paragraph(f"<b>{currency} {invoice.total:,.2f}</b>", ParagraphStyle('total_val', parent=right_style, fontName='Helvetica-Bold', fontSize=12, textColor=accent))
    ])

    items_table = Table(item_data, colWidths=[90 * mm, 20 * mm, 35 * mm, 35 * mm], repeatRows=1)
    items_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), band),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.HexColor(theme['band_text'])),
        ('GRID' if theme['grid'] else 'LINEBELOW', (0, 0), (-1, -1), 0.5, colors.HexColor('#cccccc')),
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('LEFTPADDING', (0, 0), (-1, -1), 6),
        ('RIGHTPADDING', (0, 0), (-1, -1), 6),
        ('TOPPADDING', (0, 0), (-1, -1), 6),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
        ('BACKGROUND', (0, -1), (-1, -1), colors.HexColor('#f5f5f5')),
        ('LINEABOVE', (0, -1), (-1, -1), 1.5, accent),
    ]))
    story.append(items_table)
    story.append(Spacer(1, 15))

    # ========== PAYMENT TERMS ==========
    if invoice.notes:
        story.append(Paragraph("Notes", heading_style))
        story.append(Paragraph(invoice.notes, normal_style))
        story.append(Spacer(1, 10))

    terms_data = [
        [Paragraph("Payment Terms", heading_style), ""],
        [Paragraph(
            f"Please make payment by {invoice.due_date.strftime('%d %b %Y')}.<br/>"
            f"Payment methods: Bank Transfer, UPI, Cheque.<br/>"
            f"Thank you for your business!",
            normal_style
        ), ""]
    ]
    terms_table = Table(terms_data, colWidths=[125 * mm, 55 * mm])
    terms_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (0, 0), band),
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('LEFTPADDING', (0, 0), (-1, -1), 6),
        ('TOPPADDING', (0, 0), (-1, -1), 6),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
    ]))
    story.append(terms_table)

    doc.build(story)
    buffer.seek(0)
    return buffer