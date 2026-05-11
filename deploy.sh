#!/bin/bash

# Configuration
APP_NAME="productflow"
# Automatically detect the directory where this script is located
APP_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" &> /dev/null && pwd )"
SERVICE_FILE="/etc/systemd/system/$APP_NAME.service"

echo "🚀 Starting Deployment Process..."

# 1. Stop existing service
echo "🛑 Stopping service..."
sudo systemctl stop $APP_NAME || true

# 2. Update dependencies and build frontend
echo "📦 Building Frontend..."
cd $APP_DIR/client
npm install
npm run build

# 3. Update dependencies and build backend
echo "📦 Building Backend..."
cd $APP_DIR/server
npm install
npm run build

# 4. Ensure systemd service exists
if [ ! -f "$SERVICE_FILE" ]; then
    echo "📄 Creating systemd service file..."
    cat <<EOF | sudo tee $SERVICE_FILE
[Unit]
Description=ProductFlow Fullstack Application
After=network.target postgresql.service

[Service]
Type=simple
User=$(whoami)
WorkingDirectory=$APP_DIR/server
ExecStart=/usr/bin/node dist/index.js
Restart=always
Environment=NODE_ENV=production
# Add your environment variables here if needed
# Environment=PORT=5001
# Environment=DATABASE_URL=postgres://user:pass@localhost:5432/dbname

[Install]
WantedBy=multi-user.target
EOF
    sudo systemctl daemon-reload
    sudo systemctl enable $APP_NAME
fi

# 5. Reload and Restart
echo "🔄 Reloading and Restarting service..."
sudo systemctl daemon-reload
sudo systemctl restart $APP_NAME

# 6. Check status
echo "📊 Service Status:"
sudo systemctl status $APP_NAME --no-pager

echo "✅ Deployment Complete!"
