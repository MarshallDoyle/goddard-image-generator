"""
NASA AI Image Generator - Flask Backend
Internal NASA AI Image Generation Web Application

Powered by Google Gemini API for image generation.

TODO: Replace authentication stub with NASA SSO/CAC integration
"""

import os
import uuid
import sqlite3
import hashlib
import secrets
import base64
from datetime import datetime, timedelta, UTC
from functools import wraps
from io import BytesIO
from contextlib import contextmanager

# PostgreSQL support (optional)
try:
    import psycopg2
    from psycopg2 import pool
    from psycopg2.extras import RealDictCursor
    POSTGRES_AVAILABLE = True
except ImportError:
    POSTGRES_AVAILABLE = False

from flask import (
    Flask,
    request,
    jsonify,
    render_template,
    session,
    send_from_directory,
    g,
)
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
from werkzeug.security import check_password_hash, generate_password_hash
from dotenv import load_dotenv
from PIL import Image

# LiteLLM via OpenAI-compatible client
from openai import OpenAI

# GitHub OAuth
from authlib.integrations.flask_client import OAuth

from watermark import apply_watermarks, validate_watermark_options

# Load environment variables
load_dotenv()

app = Flask(__name__)
app.secret_key = os.getenv("FLASK_SECRET_KEY", secrets.token_hex(32))

# Configuration
UPLOAD_FOLDER = os.path.join(os.path.dirname(os.path.abspath(__file__)), "uploads")
DATABASE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "nasa_imagery.db")
MAX_PROMPT_LENGTH = 1000

# Database Configuration
DATABASE_TYPE = os.getenv("DATABASE_TYPE", "sqlite").lower()

# PostgreSQL Configuration
POSTGRES_HOST = os.getenv("POSTGRES_HOST", "localhost")
POSTGRES_PORT = int(os.getenv("POSTGRES_PORT", "5432"))
POSTGRES_DB = os.getenv("POSTGRES_DB", "nasa_imagery")
POSTGRES_USER = os.getenv("POSTGRES_USER", "postgres")
POSTGRES_PASSWORD = os.getenv("POSTGRES_PASSWORD", "")

# Connection Pool Settings
POOL_MIN_CONNECTIONS = int(os.getenv("POOL_MIN_CONNECTIONS", "2"))
POOL_MAX_CONNECTIONS = int(os.getenv("POOL_MAX_CONNECTIONS", "10"))

# Global connection pool for PostgreSQL
_connection_pool = None

# LiteLLM Model Mapping
LITELLM_MODELS = {
    "flash": "gemini-flash-image",
    "pro": "gemini-pro-image"
}
DEFAULT_MODEL = "flash"

# Gemini supported aspect ratios
ALLOWED_ASPECT_RATIOS = ["1:1", "2:3", "3:2", "3:4", "4:3", "4:5", "5:4", "9:16", "16:9"]

# Gemini supported resolutions (Pro model only for 4K)
ALLOWED_RESOLUTIONS = ["1K", "2K"]

# Style prompts - concatenated to user prompt (not displayed, saved as metadata)
STYLE_PROMPTS = {
    "none": "",
    "digital_art": "Digital art with a surreal, AI-generated aesthetic. Vibrant gradients, ethereal glow, smooth impossible geometries, and dreamlike atmosphere.",
    "retro_futuristic": "Synthwave style with neon pink and cyan colors, chrome reflections, retro-futuristic 80s aesthetic, glowing grid lines, and dramatic backlighting.",
    "illustrated": "Anime art style with cel shading, vibrant colors, expressive features, clean linework, and dynamic composition in the style of Japanese animation.",
    "3d_render": "High-quality 3D render with soft global illumination, subtle subsurface scattering, clean materials, and a polished CGI appearance.",
    "watercolor": "Traditional watercolor painting style with soft edges, visible paper texture, gentle color bleeds, and delicate brushwork.",
    "studio_photo": "Professional studio photograph with controlled three-point lighting, shallow depth of field, crisp focus, and clean neutral background. Shot on high-end DSLR.",
    "editorial": "High-end editorial photography style with dramatic directional lighting, rich contrast, magazine-quality retouching, and cinematic color grading.",
    "product_photo": "Professional e-commerce product photography on seamless white background, soft even lighting, sharp focus throughout, color-accurate, ultra-clean presentation.",
    "infographic": "Clean corporate infographic style with flat design, professional color palette, clear visual hierarchy, modern sans-serif typography, and business-appropriate aesthetics.",
    "icon": "Minimalist flat design icon style with simple geometric shapes, limited color palette, clean lines, and scalable vector-like appearance.",
    "presentation": "Professional presentation slide graphic with clean layout, subtle gradients, corporate-friendly colors, ample white space, and modern business design.",
    "technical": "Clear technical diagram style with precise lines, labeled components, neutral color coding, professional annotations, and instructional clarity."
}

# Ensure upload folder exists
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# Rate limiting
limiter = Limiter(
    key_func=get_remote_address,
    app=app,
    default_limits=["200 per day", "50 per hour"],
    storage_uri="memory://",
)

# LiteLLM client (OpenAI-compatible endpoint)
litellm_client = OpenAI(
    api_key=os.getenv("LITELLM_API_KEY", "sk-litellm-master"),
    base_url=os.getenv("LITELLM_BASE_URL", "http://localhost:4000")
)

# GitHub OAuth setup
oauth = OAuth(app)
github = oauth.register(
    name='github',
    client_id=os.getenv("GITHUB_CLIENT_ID"),
    client_secret=os.getenv("GITHUB_CLIENT_SECRET"),
    access_token_url='https://github.com/login/oauth/access_token',
    authorize_url='https://github.com/login/oauth/authorize',
    api_base_url='https://api.github.com/',
    client_kwargs={'scope': 'user:email read:user'},
)


# =============================================================================
# Database Setup
# =============================================================================

def init_connection_pool():
    """Initialize PostgreSQL connection pool."""
    global _connection_pool
    if DATABASE_TYPE == "postgres":
        if not POSTGRES_AVAILABLE:
            raise RuntimeError("PostgreSQL requested but psycopg2 is not installed")
        _connection_pool = pool.ThreadedConnectionPool(
            POOL_MIN_CONNECTIONS,
            POOL_MAX_CONNECTIONS,
            host=POSTGRES_HOST,
            port=POSTGRES_PORT,
            database=POSTGRES_DB,
            user=POSTGRES_USER,
            password=POSTGRES_PASSWORD
        )


def get_db():
    """Get database connection for current request."""
    if "db" not in g:
        if DATABASE_TYPE == "postgres":
            if _connection_pool is None:
                raise RuntimeError("PostgreSQL connection pool not initialized")
            g.db = _connection_pool.getconn()
        else:
            g.db = sqlite3.connect(DATABASE)
            g.db.row_factory = sqlite3.Row
    return g.db


def get_cursor(db):
    """Get cursor with appropriate row factory for the database type."""
    if DATABASE_TYPE == "postgres":
        return db.cursor(cursor_factory=RealDictCursor)
    else:
        return db.cursor()


@app.teardown_appcontext
def close_db(exception):
    """Close database connection at end of request."""
    db = g.pop("db", None)
    if db is not None:
        if DATABASE_TYPE == "postgres" and _connection_pool is not None:
            _connection_pool.putconn(db)
        else:
            db.close()


def adapt_query(query):
    """Convert SQLite-style placeholders to PostgreSQL-style if needed."""
    if DATABASE_TYPE == "postgres":
        return query.replace("?", "%s")
    return query


def init_db_sqlite():
    """Initialize SQLite database schema."""
    db = sqlite3.connect(DATABASE)
    cursor = db.cursor()

    # Users table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            last_login TIMESTAMP
        )
    """)

    # Generated images table (updated for Gemini API)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS images (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            filename TEXT NOT NULL,
            prompt TEXT NOT NULL,
            aspect_ratio TEXT NOT NULL DEFAULT '1:1',
            resolution TEXT NOT NULL DEFAULT '1K',
            model TEXT NOT NULL DEFAULT 'flash',
            style TEXT NOT NULL DEFAULT 'none',
            generation_mode TEXT DEFAULT 'text-to-image',
            source_image_id TEXT,
            watermarks TEXT NOT NULL,
            shared INTEGER DEFAULT 1,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id)
        )
    """)

    # Generation logs table (for audit/governance)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS generation_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id TEXT NOT NULL,
            prompt TEXT NOT NULL,
            watermarks TEXT NOT NULL,
            ip_address TEXT,
            user_agent TEXT,
            timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            status TEXT NOT NULL,
            error_message TEXT
        )
    """)

    # One-time codes table (for email auth stub)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS auth_codes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT NOT NULL,
            code TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            used INTEGER DEFAULT 0
        )
    """)

    db.commit()
    db.close()


def init_db_postgres():
    """Initialize PostgreSQL database schema."""
    if not POSTGRES_AVAILABLE:
        raise RuntimeError("PostgreSQL requested but psycopg2 is not installed")

    conn = psycopg2.connect(
        host=POSTGRES_HOST,
        port=POSTGRES_PORT,
        database=POSTGRES_DB,
        user=POSTGRES_USER,
        password=POSTGRES_PASSWORD
    )
    cursor = conn.cursor()

    # Users table with PostgreSQL types
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id UUID PRIMARY KEY,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            last_login TIMESTAMP WITH TIME ZONE
        )
    """)

    # Generated images table with PostgreSQL types
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS images (
            id UUID PRIMARY KEY,
            user_id UUID NOT NULL REFERENCES users(id),
            filename TEXT NOT NULL,
            prompt TEXT NOT NULL,
            aspect_ratio TEXT NOT NULL DEFAULT '1:1',
            resolution TEXT NOT NULL DEFAULT '1K',
            model TEXT NOT NULL DEFAULT 'flash',
            style TEXT NOT NULL DEFAULT 'none',
            generation_mode TEXT DEFAULT 'text-to-image',
            source_image_id TEXT,
            watermarks TEXT NOT NULL,
            shared BOOLEAN DEFAULT TRUE,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        )
    """)

    # Generation logs table with PostgreSQL types
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS generation_logs (
            id SERIAL PRIMARY KEY,
            user_id UUID NOT NULL,
            prompt TEXT NOT NULL,
            watermarks TEXT NOT NULL,
            ip_address TEXT,
            user_agent TEXT,
            timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            status TEXT NOT NULL,
            error_message TEXT
        )
    """)

    # One-time codes table with PostgreSQL types
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS auth_codes (
            id SERIAL PRIMARY KEY,
            email TEXT NOT NULL,
            code TEXT NOT NULL,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            used BOOLEAN DEFAULT FALSE
        )
    """)

    # Create performance indexes
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_images_user_id ON images(user_id)")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_images_created_at ON images(created_at)")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_images_shared ON images(shared)")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_generation_logs_user_id ON generation_logs(user_id)")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_generation_logs_timestamp ON generation_logs(timestamp)")

    conn.commit()
    conn.close()


def init_db():
    """Initialize the database schema based on DATABASE_TYPE."""
    if DATABASE_TYPE == "postgres":
        init_db_postgres()
    else:
        init_db_sqlite()


# =============================================================================
# Authentication
# =============================================================================
# TODO: Replace this authentication stub with NASA SSO/CAC integration
# This is a placeholder for development purposes only.
# Production deployment MUST use NASA's official authentication systems.

def login_required(f):
    """Decorator to require authentication for endpoints."""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if "user_id" not in session:
            return jsonify({"error": "Authentication required"}), 401
        return f(*args, **kwargs)
    return decorated_function


@app.route("/api/auth/register", methods=["POST"])
@limiter.limit("5 per hour")
def register():
    """
    Register a new user account.
    TODO: Replace with NASA SSO - this is a development stub.
    """
    data = request.get_json()
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    # Validate email format (basic check)
    if not email or "@" not in email:
        return jsonify({"error": "Invalid email address"}), 400

    # For dev purposes, require @nasa.gov email
    if not email.endswith("@nasa.gov"):
        return jsonify({"error": "Only @nasa.gov email addresses are allowed"}), 400

    if len(password) < 8:
        return jsonify({"error": "Password must be at least 8 characters"}), 400

    db = get_db()
    cursor = get_cursor(db)

    # Check if user exists
    cursor.execute(adapt_query("SELECT id FROM users WHERE email = ?"), (email,))
    if cursor.fetchone():
        return jsonify({"error": "Email already registered"}), 400

    # Create user
    user_id = str(uuid.uuid4())
    password_hash = generate_password_hash(password)

    cursor.execute(
        adapt_query("INSERT INTO users (id, email, password_hash) VALUES (?, ?, ?)"),
        (user_id, email, password_hash)
    )
    db.commit()

    return jsonify({"message": "Registration successful", "user_id": user_id}), 201


@app.route("/api/auth/login", methods=["POST"])
@limiter.limit("10 per minute")
def login():
    """
    Login with email and password.
    TODO: Replace with NASA SSO/CAC - this is a development stub.
    """
    data = request.get_json()
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    # Dev bypass password (for testing only)
    dev_password = os.getenv("DEV_AUTH_PASSWORD")

    db = get_db()
    cursor = get_cursor(db)

    cursor.execute(adapt_query("SELECT id, password_hash FROM users WHERE email = ?"), (email,))
    user = cursor.fetchone()

    if not user:
        # For dev mode, auto-create user if using dev password
        if dev_password and password == dev_password and email.endswith("@nasa.gov"):
            user_id = str(uuid.uuid4())
            password_hash = generate_password_hash(password)
            cursor.execute(
                adapt_query("INSERT INTO users (id, email, password_hash) VALUES (?, ?, ?)"),
                (user_id, email, password_hash)
            )
            db.commit()
            session["user_id"] = user_id
            session["email"] = email
            return jsonify({"message": "Login successful (dev mode)", "user_id": user_id})

        return jsonify({"error": "Invalid credentials"}), 401

    # Check password (or dev password)
    if check_password_hash(user["password_hash"], password) or (dev_password and password == dev_password):
        session["user_id"] = user["id"]
        session["email"] = email

        # Update last login
        cursor.execute(
            adapt_query("UPDATE users SET last_login = ? WHERE id = ?"),
            (datetime.now(UTC), user["id"])
        )
        db.commit()

        return jsonify({"message": "Login successful", "user_id": user["id"]})

    return jsonify({"error": "Invalid credentials"}), 401


@app.route("/api/auth/logout", methods=["POST"])
def logout():
    """Log out the current user."""
    session.clear()
    return jsonify({"message": "Logged out successfully"})


@app.route("/api/auth/status", methods=["GET"])
def auth_status():
    """Check current authentication status."""
    if "user_id" in session:
        return jsonify({
            "authenticated": True,
            "user_id": session["user_id"],
            "email": session.get("email", "")
        })
    return jsonify({"authenticated": False})


@app.route("/api/auth/github")
def github_login():
    """Initiate GitHub OAuth flow."""
    if not os.getenv("GITHUB_CLIENT_ID"):
        return jsonify({"error": "GitHub OAuth not configured"}), 500
    redirect_uri = request.url_root.rstrip('/') + '/api/auth/github/callback'
    return github.authorize_redirect(redirect_uri)


@app.route("/api/auth/github/callback")
def github_callback():
    """Handle GitHub OAuth callback."""
    try:
        token = github.authorize_access_token()
        resp = github.get('user', token=token)
        github_user = resp.json()

        # Get user emails
        emails_resp = github.get('user/emails', token=token)
        emails = emails_resp.json()

        # Find primary email or first verified email
        email = None
        for e in emails:
            if e.get('primary') and e.get('verified'):
                email = e['email'].lower()
                break
        if not email:
            for e in emails:
                if e.get('verified'):
                    email = e['email'].lower()
                    break
        if not email:
            email = github_user.get('email', '').lower()

        if not email:
            return redirect("/?error=no_email")

        # Check for NASA email requirement
        require_nasa = os.getenv("REQUIRE_NASA_EMAIL", "false").lower() == "true"
        if require_nasa and not email.endswith("@nasa.gov"):
            return redirect("/?error=nasa_email_required")

        db = get_db()
        cursor = get_cursor(db)

        # Check if user exists
        cursor.execute(adapt_query("SELECT id FROM users WHERE email = ?"), (email,))
        user = cursor.fetchone()

        if user:
            user_id = user["id"]
            # Update last login
            cursor.execute(
                adapt_query("UPDATE users SET last_login = ? WHERE id = ?"),
                (datetime.now(UTC), user_id)
            )
        else:
            # Create new user (no password for OAuth users)
            user_id = str(uuid.uuid4())
            cursor.execute(
                adapt_query("INSERT INTO users (id, email, password_hash) VALUES (?, ?, ?)"),
                (user_id, email, "oauth:github")
            )

        db.commit()

        session["user_id"] = user_id
        session["email"] = email

        return redirect("/")

    except Exception as e:
        print(f"[ERROR] GitHub OAuth failed: {e}")
        import traceback
        traceback.print_exc()
        return redirect("/?error=oauth_failed")


# =============================================================================
# Image Generation
# =============================================================================

def log_generation(user_id, prompt, watermarks, status, error_message=None):
    """Log image generation attempt for audit purposes."""
    db = get_db()
    cursor = get_cursor(db)
    cursor.execute(
        adapt_query("""INSERT INTO generation_logs
           (user_id, prompt, watermarks, ip_address, user_agent, status, error_message)
           VALUES (?, ?, ?, ?, ?, ?, ?)"""),
        (
            user_id,
            prompt,
            ",".join(watermarks),
            request.remote_addr,
            request.user_agent.string[:500] if request.user_agent else None,
            status,
            error_message
        )
    )
    db.commit()


@app.route("/api/generate", methods=["POST"])
@login_required
@limiter.limit("10 per minute")
def generate_image():
    """
    Generate an AI image using Google Gemini API with mandatory watermarks.
    Supports both text-to-image and image-to-image generation.
    Supports batch generation (1-4 images at a time).
    """
    data = request.get_json()
    user_id = session["user_id"]
    email = session.get("email", user_id)

    # Extract and validate parameters
    prompt = data.get("prompt", "").strip()
    aspect_ratio = data.get("aspect_ratio", "1:1")
    resolution = data.get("resolution", "1K")
    model_type = data.get("model", DEFAULT_MODEL)
    style = data.get("style", "none")
    generation_mode = data.get("mode", "text-to-image")
    # Support both single source_image (legacy) and multiple source_images
    source_images_data = data.get("source_images", [])  # Array of base64 encoded images
    if not source_images_data and data.get("source_image"):
        source_images_data = [data.get("source_image")]  # Legacy single image support
    num_images = min(max(int(data.get("num_images", 1)), 1), 4)  # Clamp to 1-4
    watermark_options = data.get("watermarks", ["nasa"])
    watermark_position = data.get("watermark_position", "bottom-right")
    watermark_size = data.get("watermark_size", "medium")
    watermark_opacity = data.get("watermark_opacity", "medium")

    # Validate watermark settings
    valid_positions = ["bottom-right", "bottom-left", "top-right", "top-left", "center"]
    valid_sizes = ["small", "medium", "large"]
    valid_opacities = ["light", "medium", "strong"]

    if watermark_position not in valid_positions:
        watermark_position = "bottom-right"
    if watermark_size not in valid_sizes:
        watermark_size = "medium"
    if watermark_opacity not in valid_opacities:
        watermark_opacity = "medium"

    # Validate style and get style prompt
    if style not in STYLE_PROMPTS:
        style = "none"
    style_prompt = STYLE_PROMPTS.get(style, "")

    # Validate prompt
    if not prompt:
        return jsonify({"error": "Prompt is required"}), 400

    if len(prompt) > MAX_PROMPT_LENGTH:
        return jsonify({"error": f"Prompt exceeds maximum length of {MAX_PROMPT_LENGTH} characters"}), 400

    # Validate aspect ratio
    if aspect_ratio not in ALLOWED_ASPECT_RATIOS:
        return jsonify({"error": f"Invalid aspect ratio. Allowed: {ALLOWED_ASPECT_RATIOS}"}), 400

    # Validate resolution
    if resolution not in ALLOWED_RESOLUTIONS:
        return jsonify({"error": f"Invalid resolution. Allowed: {ALLOWED_RESOLUTIONS}"}), 400

    # Validate model
    if model_type not in LITELLM_MODELS:
        model_type = DEFAULT_MODEL

    # ENFORCE mandatory watermarks - server-side validation
    watermark_options = validate_watermark_options(watermark_options)

    try:
        # For image-to-image, process and save source images (supports multiple)
        source_images_base64 = []
        source_image_filenames = []
        if generation_mode == "image-to-image" and source_images_data:
            for idx, img_data in enumerate(source_images_data[:4]):  # Max 4 source images
                # Decode base64 image
                if "," in img_data:
                    # Extract the base64 part after the data URL prefix
                    img_base64 = img_data.split(",")[1]
                else:
                    img_base64 = img_data

                image_bytes = base64.b64decode(img_base64)
                source_img = Image.open(BytesIO(image_bytes))
                source_images_base64.append(img_data if "," in img_data else f"data:image/png;base64,{img_base64}")

                # Save each source image for reference
                source_img_id = str(uuid.uuid4())
                source_img_filename = f"source_{source_img_id}.png"
                source_filepath = os.path.join(UPLOAD_FOLDER, source_img_filename)
                # Convert to RGB if necessary and save
                if source_img.mode in ('RGBA', 'P'):
                    source_img_rgb = source_img.convert('RGB')
                    source_img_rgb.save(source_filepath, "PNG")
                else:
                    source_img.save(source_filepath, "PNG")
                source_image_filenames.append(source_img_filename)

        # Store first source image filename for backwards compatibility in DB
        source_image_filename = source_image_filenames[0] if source_image_filenames else None

        # Prepare the full prompt (with style and aspect ratio)
        aspect_instruction = f"Generate this image in {aspect_ratio} aspect ratio."
        if style_prompt:
            full_prompt = f"{prompt}. {aspect_instruction} {style_prompt}"
        else:
            full_prompt = f"{prompt}. {aspect_instruction}"

        # Generate images (batch support)
        generated_images = []
        model_name = LITELLM_MODELS[model_type]
        db = get_db()
        cursor = get_cursor(db)
        timestamp = datetime.now(UTC)

        for i in range(num_images):
            # Build messages for LiteLLM (OpenAI-compatible format)
            messages = []

            # For image-to-image, include source images in the message
            if source_images_base64:
                content = []
                for img_base64 in source_images_base64:
                    content.append({
                        "type": "image_url",
                        "image_url": {"url": img_base64}
                    })
                content.append({"type": "text", "text": full_prompt})
                messages.append({"role": "user", "content": content})
            else:
                messages.append({"role": "user", "content": full_prompt})

            # Call LiteLLM via OpenAI-compatible API
            response = litellm_client.chat.completions.create(
                model=model_name,
                messages=messages,
                modalities=["text", "image"]
            )

            # Extract generated image from response
            generated_image = None
            response_text = None

            # Parse the response content
            choice = response.choices[0]
            message = choice.message

            # LiteLLM returns images in message.images array (v1.77.0+)
            if hasattr(message, 'images') and message.images:
                img_data = message.images[0]
                if isinstance(img_data, dict):
                    img_url = img_data.get("image_url", {}).get("url", "")
                    if img_url.startswith("data:"):
                        img_base64 = img_url.split(",")[1]
                        image_bytes = base64.b64decode(img_base64)
                        generated_image = Image.open(BytesIO(image_bytes))

            # Also get text content if present
            content = message.content
            if isinstance(content, str) and content:
                if content.startswith("data:image"):
                    # Fallback: content itself might be the image
                    if generated_image is None:
                        img_base64 = content.split(",")[1]
                        image_bytes = base64.b64decode(img_base64)
                        generated_image = Image.open(BytesIO(image_bytes))
                else:
                    response_text = content
            elif isinstance(content, list):
                # Handle multimodal response format
                for part in content:
                    if isinstance(part, dict):
                        if part.get("type") == "image_url" and generated_image is None:
                            img_url = part.get("image_url", {}).get("url", "")
                            if img_url.startswith("data:"):
                                img_base64 = img_url.split(",")[1]
                                image_bytes = base64.b64decode(img_base64)
                                generated_image = Image.open(BytesIO(image_bytes))
                        elif part.get("type") == "text":
                            response_text = part.get("text")

            if generated_image is None:
                raise Exception("No image was generated. The API may have returned only text.")

            # Apply watermarks (MANDATORY)
            watermarked_image = apply_watermarks(
                generated_image,
                user_id=email,
                watermark_options=watermark_options,
                timestamp=timestamp,
                position=watermark_position,
                size=watermark_size,
                opacity=watermark_opacity
            )

            # Generate unique filename
            image_id = str(uuid.uuid4())
            filename = f"{image_id}.png"
            filepath = os.path.join(UPLOAD_FOLDER, filename)

            # Save watermarked image as PNG to preserve quality
            watermarked_image.save(filepath, "PNG")

            # Save metadata to database (shared=TRUE by default - opt-out model)
            shared_value = True if DATABASE_TYPE == "postgres" else 1
            cursor.execute(
                adapt_query("""INSERT INTO images
                   (id, user_id, filename, prompt, aspect_ratio, resolution, model, style, generation_mode, source_image_id, watermarks, shared, created_at)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"""),
                (
                    image_id,
                    user_id,
                    filename,
                    prompt,
                    aspect_ratio,
                    resolution,
                    model_type,
                    style,
                    generation_mode,
                    source_image_filename,  # Store filename of source image
                    ",".join(watermark_options),
                    shared_value,
                    timestamp
                )
            )

            generated_images.append({
                "image_id": image_id,
                "image_url": f"/uploads/{filename}",
                "prompt": prompt,
                "response_text": response_text,
                "aspect_ratio": aspect_ratio,
                "resolution": resolution,
                "model": model_type,
                "style": style,
                "mode": generation_mode,
                "source_image_url": f"/uploads/{source_image_filename}" if source_image_filename else None,
                "watermarks": watermark_options,
                "shared": True,
                "created_at": timestamp.isoformat()
            })

        db.commit()

        # Log successful generation
        log_generation(user_id, prompt, watermark_options, "success")

        # Return response - single image format for backwards compatibility, batch format for multiple
        if len(generated_images) == 1:
            return jsonify({
                "success": True,
                **generated_images[0]
            })
        else:
            return jsonify({
                "success": True,
                "images": generated_images,
                "count": len(generated_images)
            })

    except Exception as e:
        error_msg = str(e)
        # Print full error to console for debugging
        print(f"[ERROR] Image generation failed: {error_msg}")
        import traceback
        traceback.print_exc()

        log_generation(user_id, prompt, watermark_options, "error", error_msg)

        # Check for specific error types
        if "SAFETY" in error_msg.upper() or "BLOCKED" in error_msg.upper():
            return jsonify({"error": "Content was blocked by safety filters", "details": error_msg}), 400
        elif "RATE" in error_msg.upper() or "QUOTA" in error_msg.upper() or "429" in error_msg:
            return jsonify({"error": "API rate limit exceeded. Please try again later.", "details": error_msg}), 429
        elif "404" in error_msg or "NOT_FOUND" in error_msg.upper():
            return jsonify({"error": "Model not found. The image generation model may not be available.", "details": error_msg}), 400
        else:
            return jsonify({"error": "Failed to generate image", "details": error_msg}), 500


# =============================================================================
# Image Management
# =============================================================================

@app.route("/uploads/<filename>")
@login_required
def serve_image(filename):
    """Serve uploaded images (authenticated only)."""
    # Sanitize filename to prevent directory traversal
    if ".." in filename or "/" in filename or "\\" in filename:
        return jsonify({"error": "Invalid filename"}), 400

    return send_from_directory(UPLOAD_FOLDER, filename)


@app.route("/api/images/my", methods=["GET"])
@login_required
def get_my_images():
    """Get all images for the current user."""
    user_id = session["user_id"]
    db = get_db()
    cursor = get_cursor(db)

    cursor.execute(
        adapt_query("""SELECT id, filename, prompt, aspect_ratio, resolution, model, style, generation_mode, source_image_id, watermarks, shared, created_at
           FROM images WHERE user_id = ? ORDER BY created_at DESC"""),
        (user_id,)
    )

    images = []
    for row in cursor.fetchall():
        source_img = row["source_image_id"]
        images.append({
            "id": row["id"],
            "url": f"/uploads/{row['filename']}",
            "prompt": row["prompt"],
            "aspect_ratio": row["aspect_ratio"],
            "resolution": row["resolution"],
            "model": row["model"],
            "style": row["style"] if row["style"] else "none",
            "mode": row["generation_mode"],
            "source_image_url": f"/uploads/{source_img}" if source_img else None,
            "watermarks": row["watermarks"].split(","),
            "shared": bool(row["shared"]),
            "created_at": row["created_at"]
        })

    return jsonify({"images": images})


@app.route("/api/images/community", methods=["GET"])
@login_required
def get_community_images():
    """Get all shared community images."""
    db = get_db()
    cursor = get_cursor(db)

    # Use TRUE for PostgreSQL, 1 for SQLite
    shared_check = "TRUE" if DATABASE_TYPE == "postgres" else "1"
    cursor.execute(
        f"""SELECT i.id, i.filename, i.prompt, i.aspect_ratio, i.resolution, i.model, i.style,
                  i.generation_mode, i.source_image_id, i.watermarks, i.created_at, u.email
           FROM images i
           JOIN users u ON i.user_id = u.id
           WHERE i.shared = {shared_check}
           ORDER BY i.created_at DESC
           LIMIT 100"""
    )

    images = []
    for row in cursor.fetchall():
        # Anonymize email for display
        email = row["email"]
        display_name = email.split("@")[0] if email else "Anonymous"
        source_img = row["source_image_id"]

        images.append({
            "id": row["id"],
            "url": f"/uploads/{row['filename']}",
            "prompt": row["prompt"],
            "aspect_ratio": row["aspect_ratio"],
            "resolution": row["resolution"],
            "model": row["model"],
            "style": row["style"] if row["style"] else "none",
            "mode": row["generation_mode"],
            "source_image_url": f"/uploads/{source_img}" if source_img else None,
            "watermarks": row["watermarks"].split(","),
            "created_at": row["created_at"],
            "creator": display_name
        })

    return jsonify({"images": images})


@app.route("/api/images/<image_id>", methods=["GET"])
@login_required
def get_image_details(image_id):
    """Get details for a specific image."""
    user_id = session["user_id"]
    db = get_db()
    cursor = get_cursor(db)

    cursor.execute(
        adapt_query("""SELECT id, user_id, filename, prompt, aspect_ratio, resolution, model, style, generation_mode, source_image_id, watermarks, shared, created_at
           FROM images WHERE id = ?"""),
        (image_id,)
    )

    row = cursor.fetchone()
    if not row:
        return jsonify({"error": "Image not found"}), 404

    # Check if user owns the image or if it's shared
    if row["user_id"] != user_id and not row["shared"]:
        return jsonify({"error": "Access denied"}), 403

    source_img = row["source_image_id"]
    return jsonify({
        "id": row["id"],
        "url": f"/uploads/{row['filename']}",
        "prompt": row["prompt"],
        "aspect_ratio": row["aspect_ratio"],
        "resolution": row["resolution"],
        "model": row["model"],
        "style": row["style"] if row["style"] else "none",
        "mode": row["generation_mode"],
        "source_image_url": f"/uploads/{source_img}" if source_img else None,
        "watermarks": row["watermarks"].split(","),
        "shared": bool(row["shared"]),
        "created_at": row["created_at"],
        "is_owner": row["user_id"] == user_id
    })


@app.route("/api/images/<image_id>/share", methods=["POST"])
@login_required
def toggle_share_image(image_id):
    """Toggle sharing status of an image."""
    user_id = session["user_id"]
    db = get_db()
    cursor = get_cursor(db)

    # Verify ownership
    cursor.execute(
        adapt_query("SELECT user_id, shared FROM images WHERE id = ?"),
        (image_id,)
    )
    row = cursor.fetchone()

    if not row:
        return jsonify({"error": "Image not found"}), 404

    if row["user_id"] != user_id:
        return jsonify({"error": "Access denied"}), 403

    # Handle boolean toggle for both SQLite (0/1) and PostgreSQL (True/False)
    current_shared = row["shared"]
    if DATABASE_TYPE == "postgres":
        new_shared = not current_shared
    else:
        new_shared = 0 if current_shared else 1
    cursor.execute(
        adapt_query("UPDATE images SET shared = ? WHERE id = ?"),
        (new_shared, image_id)
    )
    db.commit()

    return jsonify({
        "success": True,
        "shared": bool(new_shared),
        "message": "Image shared with community" if new_shared else "Image removed from community"
    })


@app.route("/api/images/<image_id>", methods=["DELETE"])
@login_required
def delete_image(image_id):
    """Delete an image."""
    user_id = session["user_id"]
    db = get_db()
    cursor = get_cursor(db)

    # Verify ownership
    cursor.execute(
        adapt_query("SELECT user_id, filename FROM images WHERE id = ?"),
        (image_id,)
    )
    row = cursor.fetchone()

    if not row:
        return jsonify({"error": "Image not found"}), 404

    if row["user_id"] != user_id:
        return jsonify({"error": "Access denied"}), 403

    # Delete file
    filepath = os.path.join(UPLOAD_FOLDER, row["filename"])
    if os.path.exists(filepath):
        os.remove(filepath)

    # Delete database record
    cursor.execute(adapt_query("DELETE FROM images WHERE id = ?"), (image_id,))
    db.commit()

    return jsonify({"success": True, "message": "Image deleted"})


# =============================================================================
# Usage Statistics
# =============================================================================

@app.route("/api/usage", methods=["GET"])
@login_required
def get_usage_stats():
    """Get usage statistics for the current user."""
    user_id = session["user_id"]
    email = session.get("email", "")
    db = get_db()
    cursor = get_cursor(db)

    # Get user info
    cursor.execute(
        adapt_query("SELECT created_at, last_login FROM users WHERE id = ?"),
        (user_id,)
    )
    user_row = cursor.fetchone()
    account_created = user_row["created_at"] if user_row else None
    last_active = user_row["last_login"] if user_row else None

    # Get total images count
    cursor.execute(
        adapt_query("SELECT COUNT(*) as count FROM images WHERE user_id = ?"),
        (user_id,)
    )
    total_images = cursor.fetchone()["count"]

    # Get shared images count - use TRUE for PostgreSQL, 1 for SQLite
    shared_check = "TRUE" if DATABASE_TYPE == "postgres" else "1"
    cursor.execute(
        adapt_query(f"SELECT COUNT(*) as count FROM images WHERE user_id = ? AND shared = {shared_check}"),
        (user_id,)
    )
    shared_images = cursor.fetchone()["count"]

    # Get images generated today
    # PostgreSQL uses DATE() function same as SQLite
    today = datetime.now(UTC).strftime("%Y-%m-%d")
    date_func = "DATE" if DATABASE_TYPE == "postgres" else "date"
    cursor.execute(
        adapt_query(f"SELECT COUNT(*) as count FROM images WHERE user_id = ? AND {date_func}(created_at) = ?"),
        (user_id, today)
    )
    today_images = cursor.fetchone()["count"]

    # Get images generated this week
    week_ago = (datetime.now(UTC) - timedelta(days=7)).strftime("%Y-%m-%d")
    cursor.execute(
        adapt_query(f"SELECT COUNT(*) as count FROM images WHERE user_id = ? AND {date_func}(created_at) >= ?"),
        (user_id, week_ago)
    )
    week_images = cursor.fetchone()["count"]

    # Get usage by mode
    cursor.execute(
        adapt_query("SELECT COUNT(*) as count FROM images WHERE user_id = ? AND generation_mode = 'text-to-image'"),
        (user_id,)
    )
    text_to_image = cursor.fetchone()["count"]

    cursor.execute(
        adapt_query("SELECT COUNT(*) as count FROM images WHERE user_id = ? AND generation_mode = 'image-to-image'"),
        (user_id,)
    )
    image_to_image = cursor.fetchone()["count"]

    # Get usage by model
    cursor.execute(
        adapt_query("SELECT COUNT(*) as count FROM images WHERE user_id = ? AND model = 'flash'"),
        (user_id,)
    )
    model_flash = cursor.fetchone()["count"]

    cursor.execute(
        adapt_query("SELECT COUNT(*) as count FROM images WHERE user_id = ? AND model = 'pro'"),
        (user_id,)
    )
    model_pro = cursor.fetchone()["count"]

    # Get rate limit usage from generation logs
    now = datetime.now(UTC)
    minute_ago = (now - timedelta(minutes=1)).isoformat()
    hour_ago = (now - timedelta(hours=1)).isoformat()

    cursor.execute(
        adapt_query("SELECT COUNT(*) as count FROM generation_logs WHERE user_id = ? AND timestamp >= ? AND status = 'success'"),
        (user_id, minute_ago)
    )
    rate_minute = cursor.fetchone()["count"]

    cursor.execute(
        adapt_query("SELECT COUNT(*) as count FROM generation_logs WHERE user_id = ? AND timestamp >= ? AND status = 'success'"),
        (user_id, hour_ago)
    )
    rate_hour = cursor.fetchone()["count"]

    cursor.execute(
        adapt_query(f"SELECT COUNT(*) as count FROM generation_logs WHERE user_id = ? AND {date_func}(timestamp) = ? AND status = 'success'"),
        (user_id, today)
    )
    rate_day = cursor.fetchone()["count"]

    # Calculate storage used (approximate based on file sizes)
    storage_used = 0
    cursor.execute(
        adapt_query("SELECT filename FROM images WHERE user_id = ?"),
        (user_id,)
    )
    for row in cursor.fetchall():
        filepath = os.path.join(UPLOAD_FOLDER, row["filename"])
        if os.path.exists(filepath):
            storage_used += os.path.getsize(filepath)

    return jsonify({
        "email": email,
        "user_id": user_id,
        "account_created": account_created,
        "last_active": last_active,
        "total_images": total_images,
        "shared_images": shared_images,
        "today_images": today_images,
        "week_images": week_images,
        "text_to_image": text_to_image,
        "image_to_image": image_to_image,
        "model_flash": model_flash,
        "model_pro": model_pro,
        "rate_minute": rate_minute,
        "rate_hour": rate_hour,
        "rate_day": rate_day,
        "storage_used_bytes": storage_used
    })


# =============================================================================
# Frontend Routes
# =============================================================================

@app.route("/")
def index():
    """Serve the main application page."""
    return render_template("index.html")


# =============================================================================
# Error Handlers
# =============================================================================

@app.errorhandler(429)
def ratelimit_handler(e):
    """Handle rate limit exceeded errors."""
    return jsonify({
        "error": "Rate limit exceeded",
        "message": str(e.description)
    }), 429


@app.errorhandler(500)
def internal_error(e):
    """Handle internal server errors."""
    return jsonify({
        "error": "Internal server error",
        "message": "An unexpected error occurred"
    }), 500


# =============================================================================
# Application Entry Point
# =============================================================================

# Initialize database when module is imported (required for WSGI servers like gunicorn)
if DATABASE_TYPE == "postgres":
    init_connection_pool()
init_db()

if __name__ == "__main__":
    print("=" * 60)
    print("NASA AI Image Generator - Development Server")
    print("=" * 60)
    print(f"Database backend: {DATABASE_TYPE.upper()}")
    if DATABASE_TYPE == "postgres":
        print(f"PostgreSQL: {POSTGRES_HOST}:{POSTGRES_PORT}/{POSTGRES_DB}")
        print(f"Connection pool: {POOL_MIN_CONNECTIONS}-{POOL_MAX_CONNECTIONS} connections")
    else:
        print(f"SQLite database: {DATABASE}")
    print("=" * 60)
    print("WARNING: This is a development server.")
    print("TODO: Replace auth stub with NASA SSO/CAC for production")
    print("=" * 60)
    app.run(debug=os.getenv("FLASK_DEBUG", "0") == "1", host="0.0.0.0", port=5001)
