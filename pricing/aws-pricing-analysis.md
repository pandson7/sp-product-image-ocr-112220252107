# AWS Pricing Analysis: Product Image OCR Processing System

## Executive Summary

This document provides a detailed cost analysis for the product image OCR processing system using AWS services. The system leverages Amazon Bedrock with Claude 3.5 Haiku for OCR processing, AWS Lambda for serverless compute, S3 for storage, DynamoDB for data persistence, and API Gateway for REST endpoints.

## Architecture Overview

The system consists of:
- **Frontend**: React application (local development, no AWS hosting costs)
- **API Layer**: Amazon API Gateway with Lambda functions
- **Processing Layer**: AWS Lambda functions with Amazon Bedrock Claude 3.5 Haiku
- **Storage Layer**: Amazon S3 for images, DynamoDB for extracted data
- **Region**: US East (N. Virginia) - us-east-1

## Service-by-Service Pricing Analysis

### 1. Amazon Bedrock Foundation Models (Claude 3.5 Haiku)

**Selected Model**: Claude 3.5 Haiku - Most cost-effective for OCR processing
- **Input Tokens**: $0.25 per million tokens
- **Output Tokens**: $1.25 per million tokens

**Usage Assumptions**:
- Average image generates ~1,000 input tokens (image + prompt)
- Average OCR response generates ~500 output tokens (JSON product data)
- Processing 1,000 images per month

**Monthly Cost Calculation**:
- Input cost: (1,000 images × 1,000 tokens) ÷ 1,000,000 × $0.25 = $0.25
- Output cost: (1,000 images × 500 tokens) ÷ 1,000,000 × $1.25 = $0.625
- **Total Bedrock Cost**: $0.875/month

### 2. AWS Lambda

**Pricing Structure**:
- **Requests**: $0.20 per million requests
- **Compute**: $0.0000166667 per GB-second (first 6B GB-seconds)

**Lambda Functions**:
1. **upload-handler**: Generates pre-signed S3 URLs
2. **ocr-processor**: Processes images with Bedrock
3. **data-retriever**: Fetches data from DynamoDB
4. **status-checker**: Returns processing status

**Usage Assumptions**:
- 1,000 image uploads per month
- 2,000 API calls for data retrieval and status checks
- Average execution time: 2 seconds per function
- Memory allocation: 512 MB (0.5 GB)

**Monthly Cost Calculation**:
- Total requests: 3,000 (1,000 uploads + 2,000 API calls)
- Request cost: 3,000 ÷ 1,000,000 × $0.20 = $0.0006
- Compute time: 3,000 requests × 2 seconds × 0.5 GB = 3,000 GB-seconds
- Compute cost: 3,000 × $0.0000166667 = $0.05
- **Total Lambda Cost**: $0.0506/month

### 3. Amazon S3

**Pricing Structure**:
- **Storage**: $0.023 per GB-month (first 50 TB)
- **PUT Requests**: $0.005 per 1,000 requests
- **GET Requests**: $0.0004 per 1,000 requests

**Usage Assumptions**:
- Average image size: 2 MB
- 1,000 images uploaded per month
- 2,000 GET requests for image retrieval
- Total storage: 2 GB per month (cumulative)

**Monthly Cost Calculation**:
- Storage cost: 2 GB × $0.023 = $0.046
- PUT requests: 1,000 ÷ 1,000 × $0.005 = $0.005
- GET requests: 2,000 ÷ 1,000 × $0.0004 = $0.0008
- **Total S3 Cost**: $0.0518/month

### 4. Amazon DynamoDB

**Pricing Structure**:
- **Storage**: First 25 GB free, then $0.25 per GB-month
- **Read Request Units**: $0.125 per million RRUs
- **Write Request Units**: $0.625 per million WRUs

**Usage Assumptions**:
- 1,000 write operations per month (storing OCR results)
- 2,000 read operations per month (retrieving product data)
- Average item size: 2 KB
- Total storage: 2 MB per month (well within free tier)

**Monthly Cost Calculation**:
- Storage cost: $0 (within 25 GB free tier)
- Write cost: 1,000 ÷ 1,000,000 × $0.625 = $0.000625
- Read cost: 2,000 ÷ 1,000,000 × $0.125 = $0.00025
- **Total DynamoDB Cost**: $0.000875/month

### 5. Amazon API Gateway

**Pricing Structure**:
- **REST API Requests**: $3.50 per million requests (first 333 million)

**Usage Assumptions**:
- 3,000 API requests per month (uploads, retrievals, status checks)

**Monthly Cost Calculation**:
- Request cost: 3,000 ÷ 1,000,000 × $3.50 = $0.0105
- **Total API Gateway Cost**: $0.0105/month

## Total Monthly Cost Summary

| Service | Monthly Cost |
|---------|-------------|
| Amazon Bedrock (Claude 3.5 Haiku) | $0.875 |
| AWS Lambda | $0.051 |
| Amazon S3 | $0.052 |
| Amazon DynamoDB | $0.001 |
| Amazon API Gateway | $0.011 |
| **TOTAL** | **$0.99/month** |

## Usage Scenarios

### Low Usage (100 images/month)
- Bedrock: $0.0875
- Lambda: $0.0051
- S3: $0.0052
- DynamoDB: $0.0001
- API Gateway: $0.0011
- **Total**: $0.099/month

### Medium Usage (1,000 images/month)
- **Total**: $0.99/month (as calculated above)

### High Usage (10,000 images/month)
- Bedrock: $8.75
- Lambda: $0.51
- S3: $0.52
- DynamoDB: $0.01
- API Gateway: $0.11
- **Total**: $9.90/month

## Cost Optimization Recommendations

### Immediate Optimizations
1. **Use Claude 3.5 Haiku**: Most cost-effective model for OCR tasks
2. **Optimize Lambda Memory**: Right-size memory allocation based on actual usage
3. **Implement S3 Lifecycle Policies**: Move older images to cheaper storage classes
4. **Cache Frequent Queries**: Reduce DynamoDB read requests

### Long-term Optimizations
1. **Reserved Capacity**: Consider DynamoDB reserved capacity for predictable workloads
2. **Batch Processing**: Process multiple images in single Lambda invocation
3. **Image Compression**: Reduce image sizes before processing to lower token usage
4. **Prompt Optimization**: Minimize input tokens through efficient prompt engineering

## Free Tier Benefits

### First 12 Months (New AWS Account)
- **Lambda**: 1M requests/month + 400,000 GB-seconds/month free
- **S3**: 5 GB storage + 20,000 GET + 2,000 PUT requests/month free
- **DynamoDB**: 25 GB storage + 25 RCU + 25 WCU free (always free)
- **API Gateway**: 1M API calls/month free

**Estimated Free Tier Savings**: ~$0.11/month for the first year

## Cost Per Image Processing

Based on 1,000 images/month scenario:
- **Cost per image**: $0.00099
- **Cost per 1,000 images**: $0.99

## Alternative Model Comparison

| Model | Input Cost (per 1M tokens) | Output Cost (per 1M tokens) | Monthly Cost (1,000 images) |
|-------|---------------------------|----------------------------|---------------------------|
| Claude 3.5 Haiku | $0.25 | $1.25 | $0.875 |
| Claude 3 Haiku | $0.25 | $1.25 | $0.875 |
| Claude 3.5 Sonnet | $3.00 | $15.00 | $10.50 |
| Claude 3 Sonnet | $3.00 | $15.00 | $10.50 |

**Recommendation**: Claude 3.5 Haiku provides the best cost-performance ratio for OCR tasks.

## Monitoring and Alerting

### Recommended CloudWatch Alarms
1. **Monthly Bedrock Costs** > $10
2. **Lambda Invocation Errors** > 5%
3. **DynamoDB Throttling** > 0
4. **S3 Storage Growth** > 10 GB/month

### Cost Tracking
- Enable AWS Cost Explorer
- Set up billing alerts at $5, $10, and $20 thresholds
- Monitor per-service costs weekly

## Assumptions and Exclusions

### Assumptions
- Processing 1,000 images per month (medium usage)
- Average image size: 2 MB
- Average processing time: 2 seconds per Lambda function
- Standard ON DEMAND pricing model
- No data transfer costs between services in same region
- No caching or optimization applied initially

### Exclusions
- Data transfer costs to/from internet
- CloudWatch Logs storage costs
- Development and testing costs
- Custom domain and SSL certificate costs
- Backup and disaster recovery costs
- Support plan costs

## Conclusion

The product image OCR processing system is highly cost-effective, with an estimated monthly cost of **$0.99 for processing 1,000 images**. The majority of costs (88%) come from Amazon Bedrock's Claude 3.5 Haiku model, which provides excellent OCR capabilities at a competitive price point.

The system scales linearly with usage, making it suitable for both small-scale testing and production workloads. With proper optimization and the AWS Free Tier, initial development and testing costs can be minimized significantly.

---

*Analysis Date: November 22, 2025*  
*Region: US East (N. Virginia)*  
*Pricing Model: ON DEMAND*
