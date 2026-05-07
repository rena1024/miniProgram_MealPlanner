from PIL import Image, ImageDraw, ImageFont
import os

def create_rounded_rect_icon(filename, bg_color, icon_char, text_color):
    size = (81, 81)
    img = Image.new('RGBA', size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    
    # Draw rounded rectangle background (optional, or just icon)
    # Let's make it look like a modern app icon: transparent bg, colored icon
    
    # Draw a rounded square border or filled shape?
    # User wanted "consistent shape". Let's do a filled rounded square for active, outline for inactive?
    # Or just simple text/shape in the center.
    
    # Let's try a simple consistent style:
    # Active: Filled rounded square with white text
    # Inactive: Outlined rounded square with gray text
    
    rect = [5, 5, 76, 76]
    radius = 15
    
    if 'active' in filename or 'shake' in filename:
        # Filled
        draw.rounded_rectangle(rect, radius=radius, fill=bg_color)
        fill_color = 'white'
    else:
        # Outline
        draw.rounded_rectangle(rect, radius=radius, outline=bg_color, width=4)
        fill_color = bg_color

    # Draw text/symbol in center
    # Since we don't have a font file guaranteed, we'll draw simple shapes or use default font
    # Drawing simple shapes is safer than text which might look ugly with default font
    
    center = (40, 40)
    if 'home' in filename:
        # Draw House
        draw.polygon([(40, 20), (60, 40), (20, 40)], fill=fill_color) # Roof
        draw.rectangle([25, 40, 55, 60], fill=fill_color) # Body
    elif 'fridge' in filename:
        # Draw Fridge
        draw.rectangle([25, 20, 55, 60], outline=fill_color, width=3)
        draw.line([(25, 35), (55, 35)], fill=fill_color, width=3)
    elif 'recipes' in filename:
        # Draw Book
        draw.rectangle([25, 20, 55, 60], fill=fill_color)
        draw.line([(40, 20), (40, 60)], fill='white' if 'active' in filename else 'white', width=2)
    elif 'shake' in filename:
        # Draw Phone
        draw.rectangle([30, 20, 50, 60], fill=fill_color)

    img.save(f'assets/{filename}', 'PNG')
    print(f'Generated assets/{filename}')

icons = [
    ('tab-home.png', '#999999', 'H', '#999999'),
    ('tab-home-active.png', '#FF6B6B', 'H', '#FF6B6B'),
    ('tab-fridge.png', '#999999', 'F', '#999999'),
    ('tab-fridge-active.png', '#FF6B6B', 'F', '#FF6B6B'),
    ('tab-recipes.png', '#999999', 'R', '#999999'),
    ('tab-recipes-active.png', '#FF6B6B', 'R', '#FF6B6B'),
    ('shake.png', '#FF6B6B', 'S', '#FF6B6B')
]

for filename, color, char, text_color in icons:
    create_rounded_rect_icon(filename, color, char, text_color)
