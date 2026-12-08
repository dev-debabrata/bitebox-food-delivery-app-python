"""Production: refuses to start without the settings that must be explicit."""

from django.core.exceptions import ImproperlyConfigured

from .base import *

DEBUG = False
PAYMENTS_MOCK_ENABLED = False  # simulated payments never run in production
# The API map (every admin endpoint) isn't published unless asked for (API_DOCS_PUBLIC=true).
API_DOCS_PUBLIC = env.bool("API_DOCS_PUBLIC", default=False)

if len(SECRET_KEY) < 32:
    raise ImproperlyConfigured("DJANGO_SECRET_KEY must be set (32+ characters)")
if len(JWT_SECRET) < 32:
    raise ImproperlyConfigured("JWT_SECRET must be set (32+ characters)")
if not SMTP_HOST:
    import warnings

    # Never the console backend here: it prints whole emails (sign-up codes, reset and
    # verification links) into the server log. Without SMTP they are dropped instead.
    EMAIL_BACKEND = "django.core.mail.backends.dummy.EmailBackend"
    warnings.warn("SMTP_HOST is not set; emails (codes, reset links) are not sent.", stacklevel=1)
if env.str("SMS_PROVIDER", default="") in ("console", "test"):
    import warnings

    # Those providers write the text (a sign-in code) to the log: SMS is off instead.
    SMS_PROVIDER = ""
    warnings.warn(
        "SMS_PROVIDER console/test is not allowed in production; SMS is off.", stacklevel=1
    )
if not FIELD_ENCRYPTION_KEY:
    raise ImproperlyConfigured("FIELD_ENCRYPTION_KEY must be set (32 bytes, base64)")
if not ALLOWED_HOSTS:
    raise ImproperlyConfigured("DJANGO_ALLOWED_HOSTS must list the public host names")

# Behind nginx, which terminates TLS and sets X-Forwarded-Proto.
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
USE_X_FORWARDED_HOST = True
SECURE_SSL_REDIRECT = env.bool("SECURE_SSL_REDIRECT", default=True)
SECURE_REDIRECT_EXEMPT = [r"^api/v1/health"]  # internal health checks use plain HTTP
SECURE_HSTS_SECONDS = env.int("SECURE_HSTS_SECONDS", default=60 * 60 * 24 * 30)
SECURE_HSTS_INCLUDE_SUBDOMAINS = True
SECURE_HSTS_PRELOAD = False  # enable once HTTPS is stable on every subdomain
SILENCED_SYSTEM_CHECKS = ["security.W021"]  # HSTS preload is off on purpose (line above)
SECURE_CONTENT_TYPE_NOSNIFF = True
SECURE_REFERRER_POLICY = "strict-origin-when-cross-origin"
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True
CSRF_TRUSTED_ORIGINS = CLIENT_URLS
X_FRAME_OPTIONS = "DENY"

# Rate-limit counters shared by every API instance. Without a hosted Redis (REDIS_URL left at
# its localhost default) they stay in each instance's memory (base.py), so the server starts.
if REDIS_URL and not REDIS_URL.startswith("redis://localhost"):
    CACHES = {
        "default": {
            "BACKEND": "django.core.cache.backends.redis.RedisCache",
            "LOCATION": REDIS_URL,
            "OPTIONS": {"socket_connect_timeout": 2, "socket_timeout": 2},
        }
    }
