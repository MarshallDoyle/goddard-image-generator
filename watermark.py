"""
NASA AI Image Generator - Watermark Utility
Applies mandatory NASA watermarks to all generated images.
"""

from PIL import Image, ImageDraw, ImageFont
from datetime import datetime
import os

# Path to the official NASA AI Generated Content watermark icon
AI_WATERMARK_PATH = os.path.join(
    os.path.dirname(os.path.abspath(__file__)), "static", "images", "AI-watermark.png"
)


def get_font(size: int) -> ImageFont.FreeTypeFont:
    """Get a font, falling back to default if custom fonts unavailable."""
    font_paths = [
        "/System/Library/Fonts/Helvetica.ttc",  # macOS
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",  # Linux
        "C:\\Windows\\Fonts\\arial.ttf",  # Windows
        "/usr/share/fonts/TTF/DejaVuSans-Bold.ttf",  # Arch Linux
    ]

    for path in font_paths:
        if os.path.exists(path):
            try:
                return ImageFont.truetype(path, size)
            except Exception:
                continue

    try:
        return ImageFont.truetype("arial.ttf", size)
    except Exception:
        return ImageFont.load_default()


def _load_ai_watermark_icon(target_size: int) -> Image.Image:
    """Load and resize the official AI Generated Content watermark icon."""
    icon = Image.open(AI_WATERMARK_PATH).convert("RGBA")
    icon = icon.resize((target_size, target_size), Image.LANCZOS)
    return icon


def apply_watermarks(
    image: Image.Image,
    user_id: str,
    watermark_options: list[str],
    timestamp: datetime = None,
    position: str = "bottom-right",
    size: str = "medium",
    opacity: str = "medium"
) -> Image.Image:
    """
    Apply watermarks to an image.

    Args:
        image: PIL Image to watermark
        user_id: User identifier for footer watermark
        watermark_options: List of watermark types to apply
            - "nasa" (MANDATORY - always applied regardless of input)
            - "internal" - adds "INTERNAL USE ONLY" line
            - "no_distribute" - adds diagonal "DO NOT DISTRIBUTE"
            - "user_footer" - adds user ID + timestamp footer
        timestamp: When the image was generated (defaults to now)
        position: Watermark position ("bottom-right", "bottom-left", "top-right", "top-left", "center")
        size: Watermark size ("small", "medium", "large")
        opacity: Watermark opacity ("light", "medium", "strong")

    Returns:
        Watermarked PIL Image
    """
    if timestamp is None:
        timestamp = datetime.utcnow()

    # MANDATORY: Always include NASA watermark regardless of user selection
    # This is a security enforcement - cannot be bypassed
    if "nasa" not in watermark_options:
        watermark_options = ["nasa"] + list(watermark_options)

    # Convert to RGBA for transparency support
    if image.mode != "RGBA":
        image = image.convert("RGBA")

    # Create a transparent overlay
    overlay = Image.new("RGBA", image.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)

    width, height = image.size

    # Size multipliers
    size_multipliers = {
        "small": 0.6,
        "medium": 1.0,
        "large": 1.5
    }
    size_mult = size_multipliers.get(size, 1.0)

    # Opacity values (alpha 0-255) - higher because the AI watermark icon is already semi-translucent
    opacity_values = {
        "light": 102,   # 40%
        "medium": 153,  # 60%
        "strong": 255   # 100%
    }
    alpha = opacity_values.get(opacity, 128)

    # Calculate font sizes based on image dimensions and size setting
    base_font_size = int(max(16, min(width, height) // 25) * size_mult)
    small_font_size = int(max(12, base_font_size // 2))
    large_font_size = int(max(24, base_font_size * 2))

    font_main = get_font(base_font_size)
    font_small = get_font(small_font_size)

    # Colors with opacity
    watermark_color = (255, 255, 255, alpha)
    shadow_color = (0, 0, 0, int(alpha * 0.5))

    # Padding from edges
    padding = int(20 * size_mult)

    # Calculate position coordinates for a watermark element
    def get_position_coords(elem_width, elem_height, pos):
        """Calculate x, y coordinates based on position setting."""
        if pos == "bottom-right":
            return width - elem_width - padding, height - elem_height - padding
        elif pos == "bottom-left":
            return padding, height - elem_height - padding
        elif pos == "top-right":
            return width - elem_width - padding, padding
        elif pos == "top-left":
            return padding, padding
        elif pos == "center":
            return (width - elem_width) // 2, (height - elem_height) // 2
        else:
            return width - elem_width - padding, height - elem_height - padding

    # 1. MANDATORY "AI GENERATED CONTENT" icon watermark
    # Size the icon relative to the shorter image dimension
    icon_size = int(min(width, height) * 0.12 * size_mult)
    icon_size = max(48, min(icon_size, 300))  # clamp between 48-300px

    try:
        ai_icon = _load_ai_watermark_icon(icon_size)
        # Apply opacity to the icon
        icon_with_opacity = ai_icon.copy()
        icon_alpha = icon_with_opacity.split()[3]
        icon_alpha = icon_alpha.point(lambda p: int(p * (alpha / 255.0)))
        icon_with_opacity.putalpha(icon_alpha)

        x, y = get_position_coords(icon_size, icon_size, position)
        overlay.paste(icon_with_opacity, (x, y), icon_with_opacity)
    except Exception:
        # Fallback to text if icon fails to load
        font_large = get_font(large_font_size)
        nasa_text = "AI GENERATED CONTENT"
        bbox = draw.textbbox((0, 0), nasa_text, font=font_large)
        tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
        x, y = get_position_coords(tw, th, position)
        draw.text((x + 2, y + 2), nasa_text, font=font_large, fill=shadow_color)
        draw.text((x, y), nasa_text, font=font_large, fill=watermark_color)
        icon_size = th  # for secondary placement offset

    # Store main watermark position for secondary text placement
    main_x, main_y = x, y
    main_height = icon_size

    # 2. "INTERNAL USE ONLY" watermark (below or above main watermark depending on position)
    if "internal" in watermark_options:
        internal_text = "INTERNAL USE ONLY"
        bbox = draw.textbbox((0, 0), internal_text, font=font_main)
        internal_width = bbox[2] - bbox[0]
        internal_height = bbox[3] - bbox[1]

        if position.startswith("bottom"):
            # Place above the main watermark
            internal_x = main_x + (icon_size - internal_width) // 2
            internal_y = main_y - internal_height - int(10 * size_mult)
        elif position.startswith("top"):
            # Place below the main watermark
            internal_x = main_x + (icon_size - internal_width) // 2
            internal_y = main_y + main_height + int(10 * size_mult)
        else:  # center
            internal_x = main_x + (icon_size - internal_width) // 2
            internal_y = main_y + main_height + int(10 * size_mult)

        draw.text((internal_x + 1, internal_y + 1), internal_text, font=font_main, fill=shadow_color)
        draw.text((internal_x, internal_y), internal_text, font=font_main, fill=watermark_color)

    # 3. Diagonal "DO NOT DISTRIBUTE" watermark (always center)
    if "no_distribute" in watermark_options:
        diagonal_text = "DO NOT DISTRIBUTE"

        # Create a separate image for rotation
        diagonal_font = get_font(large_font_size)
        bbox = draw.textbbox((0, 0), diagonal_text, font=diagonal_font)
        diag_text_width = bbox[2] - bbox[0]
        diag_text_height = bbox[3] - bbox[1]

        # Create text image with padding
        diag_padding = 50
        txt_img = Image.new("RGBA", (diag_text_width + diag_padding * 2, diag_text_height + diag_padding * 2), (0, 0, 0, 0))
        txt_draw = ImageDraw.Draw(txt_img)

        # Draw shadow and text with current opacity
        txt_draw.text((diag_padding + 2, diag_padding + 2), diagonal_text, font=diagonal_font, fill=(0, 0, 0, int(alpha * 0.4)))
        txt_draw.text((diag_padding, diag_padding), diagonal_text, font=diagonal_font, fill=(255, 255, 255, int(alpha * 0.7)))

        # Rotate
        txt_img = txt_img.rotate(45, expand=True, resample=Image.BICUBIC)

        # Calculate center position
        paste_x = (width - txt_img.width) // 2
        paste_y = (height - txt_img.height) // 2

        # Paste onto overlay
        overlay.paste(txt_img, (paste_x, paste_y), txt_img)

    # 4. User ID + timestamp footer (opposite corner from main watermark)
    if "user_footer" in watermark_options:
        timestamp_str = timestamp.strftime("%Y-%m-%d %H:%M UTC")
        footer_text = f"Generated by {user_id} | {timestamp_str}"

        bbox = draw.textbbox((0, 0), footer_text, font=font_small)
        footer_width = bbox[2] - bbox[0]
        footer_height = bbox[3] - bbox[1]

        # Place in opposite corner
        if position == "bottom-right":
            footer_x = padding
            footer_y = height - footer_height - padding
        elif position == "bottom-left":
            footer_x = width - footer_width - padding
            footer_y = height - footer_height - padding
        elif position == "top-right":
            footer_x = padding
            footer_y = padding
        elif position == "top-left":
            footer_x = width - footer_width - padding
            footer_y = padding
        else:  # center - put at bottom left
            footer_x = padding
            footer_y = height - footer_height - padding

        draw.text((footer_x + 1, footer_y + 1), footer_text, font=font_small, fill=shadow_color)
        draw.text((footer_x, footer_y), footer_text, font=font_small, fill=(255, 255, 255, int(alpha * 0.8)))

    # Composite overlay onto image
    watermarked = Image.alpha_composite(image, overlay)

    # Convert back to RGB for saving as JPEG
    return watermarked.convert("RGB")


def validate_watermark_options(options: list[str]) -> list[str]:
    """
    Validate and sanitize watermark options.
    Ensures 'nasa' is always included.

    Args:
        options: List of requested watermark options

    Returns:
        Sanitized list with mandatory 'nasa' watermark
    """
    valid_options = {"nasa", "internal", "no_distribute", "user_footer"}

    # Filter to only valid options
    sanitized = [opt for opt in options if opt in valid_options]

    # ENFORCE: nasa watermark is mandatory
    if "nasa" not in sanitized:
        sanitized.insert(0, "nasa")

    return sanitized
