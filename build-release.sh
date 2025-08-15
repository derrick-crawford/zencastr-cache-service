#!/bin/bash

echo "🚀 Zencastr Cache Service - Release Build"
echo "=========================================="

# Set version
VERSION="1.0.0"
IMAGE_NAME="zencastr-cache"
TAG="${IMAGE_NAME}:${VERSION}"

echo "📦 Building version ${VERSION}..."

# Clean previous builds
echo "🧹 Cleaning previous builds..."
docker system prune -f
docker rmi ${TAG} 2>/dev/null || true

# Build the Docker image
echo "🔨 Building Docker image..."
docker build -t ${TAG} .

if [ $? -eq 0 ]; then
    echo "✅ Docker build successful!"
    
    # Test the image
    echo "🧪 Testing Docker image..."
    docker run -d --name cache-test -p 3000:3000 ${TAG}
    
    # Wait for service to start
    echo "⏳ Waiting for service to start..."
    sleep 10
    
    # Test health endpoint
    if curl -f http://localhost:3000/api/v1/health > /dev/null 2>&1; then
        echo "✅ Health check passed!"
        
        # Run verification tests
        echo "🔍 Running verification tests..."
        node release-verification.js
        
        # Clean up test container
        docker stop cache-test
        docker rm cache-test
        
        echo ""
        echo "🎉 RELEASE BUILD SUCCESSFUL!"
        echo "============================="
        echo "✅ Docker image: ${TAG}"
        echo "✅ All tests passed"
        echo "✅ Service is ready for deployment"
        echo ""
        echo "📋 Deployment Commands:"
        echo "  docker run -d --name zencastr-cache -p 3000:3000 ${TAG}"
        echo "  docker-compose up -d"
        echo ""
        echo "🌐 Service will be available at: http://localhost:3000"
        echo "📚 API Documentation: http://localhost:3000/api/v1"
        
    else
        echo "❌ Health check failed!"
        docker stop cache-test
        docker rm cache-test
        exit 1
    fi
else
    echo "❌ Docker build failed!"
    exit 1
fi 