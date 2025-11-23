# Design Document

## Introduction

This document outlines the technical architecture for a product image OCR processing system using AWS services. The system leverages S3 for storage, Lambda for processing, Bedrock with Claude for OCR analysis, DynamoDB for data storage, and a React frontend for user interaction.

## System Architecture

### High-Level Architecture

```
[React Frontend] → [API Gateway] → [Lambda Functions] → [Bedrock Claude]
                                        ↓
[S3 Bucket] ← [Lambda Trigger] ← [S3 Event Notification]
                                        ↓
                                   [DynamoDB]
```

### Component Overview

1. **Frontend Layer**: React application for image upload and data visualization
2. **API Layer**: API Gateway with Lambda functions for REST endpoints
3. **Processing Layer**: Event-driven Lambda functions for OCR processing
4. **Storage Layer**: S3 for images, DynamoDB for extracted data
5. **AI Layer**: Amazon Bedrock with Claude model for image analysis

## Detailed Component Design

### 1. React Frontend Application

**Technology Stack:**
- React 18+ with functional components and hooks
- Axios for API communication
- CSS modules for styling
- Local development server (no CloudFront)

**Key Components:**
- `ImageUpload`: Drag-and-drop file upload interface
- `ProcessingStatus`: Real-time status display
- `ProductDisplay`: Extracted data visualization
- `ProductList`: List of processed products

**API Integration:**
- Direct API Gateway endpoints (no proxy configuration)
- Proper CORS headers configured on backend
- Error handling for network failures

### 2. API Gateway and Lambda Functions

**API Endpoints:**
- `POST /upload`: Generate pre-signed S3 upload URL
- `GET /products`: Retrieve all processed products
- `GET /products/{id}`: Get specific product details
- `GET /status/{id}`: Check processing status

**Lambda Functions:**
- `upload-handler`: Generates pre-signed URLs for S3 uploads
- `ocr-processor`: Processes images using Bedrock Claude
- `data-retriever`: Fetches data from DynamoDB
- `status-checker`: Returns processing status

### 3. S3 Storage Configuration

**Bucket Structure:**
```
product-images-bucket/
├── raw-images/
│   └── {timestamp}-{filename}
└── processed/
    └── {image-id}/
        ├── metadata.json
        └── thumbnail.jpg
```

**Event Configuration:**
- S3 Event Notification on object creation
- Triggers OCR processing Lambda function
- Filters for image file types (jpg, png, jpeg)

### 4. OCR Processing with Bedrock

**Claude Model Integration:**
- Model: Claude 3 Sonnet via Bedrock
- Input: Base64 encoded image + structured prompt
- Output: JSON formatted product specifications

**Prompt Engineering:**
```
Analyze this product image and extract the following information in JSON format:
{
  "productName": "string",
  "brand": "string", 
  "category": "string",
  "price": {"value": number, "currency": "string"},
  "dimensions": {"length": number, "width": number, "height": number, "unit": "string"},
  "weight": {"value": number, "unit": "string"},
  "description": "string",
  "additionalSpecs": {}
}
```

### 5. DynamoDB Data Model

**Table: ProductSpecifications**
- Partition Key: `productId` (String)
- Sort Key: `timestamp` (Number)

**Item Structure:**
```json
{
  "productId": "uuid",
  "timestamp": 1234567890,
  "imageUrl": "s3://bucket/path",
  "processingStatus": "complete|processing|failed",
  "extractedData": {
    "productName": "string",
    "brand": "string",
    "category": "string",
    "price": {"value": 29.99, "currency": "USD"},
    "dimensions": {"length": 10, "width": 5, "height": 2, "unit": "cm"},
    "weight": {"value": 150, "unit": "g"},
    "description": "string",
    "additionalSpecs": {}
  },
  "errorMessage": "string (if failed)"
}
```

## Security Design

### IAM Roles and Policies

**Lambda Execution Role:**
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "s3:GetObject",
        "s3:PutObject"
      ],
      "Resource": "arn:aws:s3:::product-images-bucket/*"
    },
    {
      "Effect": "Allow", 
      "Action": [
        "dynamodb:PutItem",
        "dynamodb:GetItem",
        "dynamodb:Query",
        "dynamodb:UpdateItem"
      ],
      "Resource": "arn:aws:dynamodb:region:account:table/ProductSpecifications"
    },
    {
      "Effect": "Allow",
      "Action": [
        "bedrock:InvokeModel"
      ],
      "Resource": "arn:aws:bedrock:region::foundation-model/anthropic.claude-3-sonnet*"
    }
  ]
}
```

### CORS Configuration

**API Gateway CORS:**
- Allow Origins: `http://localhost:3000` (development)
- Allow Methods: GET, POST, OPTIONS
- Allow Headers: Content-Type, Authorization
- Expose Headers: Content-Length, Date

## Data Flow Sequence

### Image Upload and Processing Flow

```
1. User selects image in React frontend
2. Frontend calls POST /upload API
3. Lambda generates pre-signed S3 URL
4. Frontend uploads image directly to S3
5. S3 triggers OCR processing Lambda
6. Lambda downloads image from S3
7. Lambda calls Bedrock Claude with image
8. Claude returns extracted product data
9. Lambda saves data to DynamoDB
10. Frontend polls status endpoint
11. Frontend displays extracted data
```

## Performance Considerations

### Scalability
- Lambda functions auto-scale based on demand
- DynamoDB on-demand billing for variable workloads
- S3 handles unlimited storage requirements

### Optimization
- Image compression before Bedrock processing
- Caching of frequently accessed product data
- Batch processing for multiple images

### Error Handling
- Retry logic for transient failures
- Dead letter queues for failed processing
- Comprehensive logging with CloudWatch

## Deployment Architecture

### CDK Infrastructure
- Single CDK stack for all resources
- Environment-specific configurations
- Automated resource cleanup

### Local Development
- React dev server on localhost:3000
- Local AWS credentials for API testing
- Sample images in ~/ea_sample_docs/ocr for testing

## Testing Strategy

### End-to-End Testing Requirements
1. Use real sample images from ~/ea_sample_docs/ocr
2. Test complete user workflow through React frontend
3. Verify drag-and-drop functionality works in browser
4. Validate real-time status updates appear
5. Confirm extracted data renders properly in UI
6. Test API endpoints accessibility (no CORS issues)
7. Verify data persistence in DynamoDB
8. Validate error handling for various scenarios

### Integration Points
- S3 to Lambda event triggering
- Lambda to Bedrock API calls
- Lambda to DynamoDB data operations
- Frontend to API Gateway communication
