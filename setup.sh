#!/bin/bash

# Print colorful messages
print_message() {
    echo -e "\033[1;34m>>> $1\033[0m"
}

print_error() {
    echo -e "\033[1;31m>>> Error: $1\033[0m"
}

print_success() {
    echo -e "\033[1;32m>>> Success: $1\033[0m"
}

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    print_error "Node.js is not installed. Please install Node.js first."
    exit 1
fi

# Check if Python is installed
if ! command -v python3 &> /dev/null; then
    print_error "Python3 is not installed. Please install Python3 first."
    exit 1
fi

# Create necessary directories
print_message "Creating necessary directories..."
mkdir -p public/textures public/fonts

# Install Node.js dependencies
print_message "Installing Node.js dependencies..."
npm install --legacy-peer-deps

# Set up Python virtual environment
print_message "Setting up Python virtual environment..."
python3 -m venv venv
source venv/bin/activate

# Install Python dependencies
print_message "Installing Python dependencies..."
pip install numpy pandas scikit-learn matplotlib

# Create textures
print_message "Creating texture files..."
# Grid texture
convert -size 100x100 xc:transparent -fill white -draw "line 0,0 100,0 line 0,0 0,100" -draw "path 'M 10,0 L 10,100 M 20,0 L 20,100 M 30,0 L 30,100 M 40,0 L 40,100 M 50,0 L 50,100 M 60,0 L 60,100 M 70,0 L 70,100 M 80,0 L 80,100 M 90,0 L 90,100 M 0,10 L 100,10 M 0,20 L 100,20 M 0,30 L 100,30 M 0,40 L 100,40 M 0,50 L 100,50 M 0,60 L 100,60 M 0,70 L 100,70 M 0,80 L 100,80 M 0,90 L 100,90'" -alpha set -background none public/textures/grid.png

# Noise texture
convert -size 256x256 xc: +noise Random -colorspace Gray -contrast-stretch 0 public/textures/noise.png

# Euro bill and coin placeholders
convert -size 512x256 xc:green -fill white -draw "text 50,128 '€'" public/textures/euro-bill.jpg
convert -size 256x256 xc:gold -fill white -draw "circle 128,128 128,64" -draw "text 100,140 '€'" public/textures/euro-coin.jpg

# Run the data setup
print_message "Running data setup..."
npm run setup

print_success "Setup completed successfully!"
print_message "You can now start the development server with: npm run dev" 