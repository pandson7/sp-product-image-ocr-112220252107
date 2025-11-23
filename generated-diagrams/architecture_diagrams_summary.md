# Product Image OCR Processing System - Architecture Diagrams

## Overview
This document contains AWS architecture diagrams for the product image OCR processing system that leverages S3, Lambda, Bedrock Claude, DynamoDB, and a React frontend for automated product specification extraction from images.

## Generated Diagrams

### 1. Main Architecture Diagram
**File:** `main_architecture.png`
**Description:** High-level system architecture showing the core components and their relationships:
- React Frontend for user interaction
- API Gateway for REST endpoints
- Lambda Functions (Upload Handler, OCR Processor, Data Retriever, Status Checker)
- S3 Bucket for image storage
- Bedrock Claude 3 Sonnet for OCR processing
- DynamoDB for extracted data storage

### 2. Data Flow Sequence Diagram
**File:** `data_flow_sequence.png`
**Description:** Detailed step-by-step data flow showing the complete user journey:
1. User selects and uploads image through React app
2. API Gateway generates pre-signed S3 URL
3. Image uploaded directly to S3
4. S3 event triggers OCR processing Lambda
5. Lambda calls Bedrock Claude for image analysis
6. Extracted data saved to DynamoDB
7. Frontend polls for status and retrieves results

### 3. Security & IAM Architecture Diagram
**File:** `security_iam_architecture.png`
**Description:** Security architecture focusing on IAM roles and permissions:
- CORS configuration for React frontend
- Lambda execution roles with specific permissions
- S3 bucket access controls
- Bedrock model access permissions
- DynamoDB table access controls
- KMS encryption for data at rest
- Optional WAF protection

### 4. Deployment Architecture Diagram
**File:** `deployment_architecture.png`
**Description:** Infrastructure deployment and development environment:
- AWS CDK for Infrastructure as Code
- CloudFormation stack deployment
- Development environment with local React server
- Sample images for testing
- CloudWatch monitoring and X-Ray tracing
- Auto-scaling capabilities

## Key Architecture Decisions

### Event-Driven Processing
- S3 event notifications trigger OCR processing automatically
- Asynchronous processing allows for better scalability
- Status polling mechanism for real-time updates

### Security Best Practices
- Least privilege IAM roles for each Lambda function
- Pre-signed URLs for secure S3 uploads
- CORS configuration for cross-origin requests
- Encryption at rest using KMS

### Scalability Considerations
- Lambda functions auto-scale based on demand
- DynamoDB on-demand billing for variable workloads
- S3 handles unlimited storage requirements
- API Gateway provides managed scaling

### AI/ML Integration
- Amazon Bedrock Claude 3 Sonnet for advanced OCR capabilities
- Structured prompts for consistent JSON output
- Error handling for AI service failures

## File Locations
All diagrams are stored in:
`/home/pandson/echo-architect-artifacts/sp-product-image-ocr-112220252107/generated-diagrams/generated-diagrams/`

## Technical Specifications
- **Frontend:** React 18+ with functional components
- **API:** REST API via API Gateway
- **Compute:** AWS Lambda (Node.js/Python runtime)
- **Storage:** S3 for images, DynamoDB for structured data
- **AI/ML:** Amazon Bedrock Claude 3 Sonnet
- **Infrastructure:** AWS CDK for deployment
- **Monitoring:** CloudWatch Logs, Metrics, and X-Ray tracing

## Testing Strategy
- End-to-end testing with sample images from `~/ea_sample_docs/ocr`
- Real-time status updates validation
- CORS and API accessibility testing
- Data persistence verification in DynamoDB
- Error handling scenarios testing
