"""WSGI entrypoint for gunicorn / Cloud Run."""
import os

from django.core.wsgi import get_wsgi_application

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "araknet_ml.settings")

application = get_wsgi_application()
