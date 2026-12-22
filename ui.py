"""Small bridge between Flask and the React interface."""
import os
from datetime import date, datetime


def _field(field):
    value = field.data
    if field.type == 'PasswordField':
        value = ''
    elif value is None:
        value = ''
    elif isinstance(value, (date, datetime)):
        value = value.isoformat()
    else:
        value = str(value)
    data = {
        'name': field.name,
        'type': field.type,
        'label': field.label.text,
        'value': value,
        'required': bool(field.flags.required),
        'errors': [str(e) for e in field.errors],
    }
    if field.type == 'SelectField':
        data['choices'] = [[str(v), label] for v, label in field.choices]
    return data


def form_data(form):
    """Turn a WTForms form into JSON-friendly data for React."""
    csrf = getattr(form, 'csrf_token', None)
    return {
        'csrf': csrf.current_token if csrf else '',
        'fields': {f.name: _field(f) for f in form if f.type not in ('CSRFTokenField', 'SubmitField')},
    }


def init_ui(app):
    app.jinja_env.filters['form_data'] = form_data

    @app.context_processor
    def asset_version():
        # Changes whenever the bundle is rebuilt, so browsers never serve a stale one.
        path = os.path.join(app.static_folder, 'app', 'app.js')
        return {'asset_version': int(os.path.getmtime(path)) if os.path.exists(path) else 0}
