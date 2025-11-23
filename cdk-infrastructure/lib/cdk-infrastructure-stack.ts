import * as cdk from 'aws-cdk-lib';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as s3n from 'aws-cdk-lib/aws-s3-notifications';
import { Construct } from 'constructs';

export class ProductImageOcrStack112220252107 extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    const suffix = '112220252107';

    // S3 Bucket for image storage
    const imageBucket = new s3.Bucket(this, `ProductImagesBucket${suffix}`, {
      bucketName: `product-images-bucket-${suffix}`,
      cors: [{
        allowedMethods: [s3.HttpMethods.GET, s3.HttpMethods.PUT, s3.HttpMethods.POST],
        allowedOrigins: ['http://localhost:3000'],
        allowedHeaders: ['*'],
        exposedHeaders: ['ETag']
      }],
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      autoDeleteObjects: true
    });

    // DynamoDB table for product specifications
    const productTable = new dynamodb.Table(this, `ProductSpecifications${suffix}`, {
      tableName: `ProductSpecifications-${suffix}`,
      partitionKey: { name: 'productId', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'timestamp', type: dynamodb.AttributeType.NUMBER },
      billingMode: dynamodb.BillingMode.PROVISIONED,
      readCapacity: 5,
      writeCapacity: 5,
      removalPolicy: cdk.RemovalPolicy.DESTROY
    });

    // Enable auto scaling
    productTable.autoScaleReadCapacity({
      minCapacity: 1,
      maxCapacity: 10
    });
    productTable.autoScaleWriteCapacity({
      minCapacity: 1,
      maxCapacity: 10
    });

    // IAM role for Lambda functions
    const lambdaRole = new iam.Role(this, `LambdaExecutionRole${suffix}`, {
      assumedBy: new iam.ServicePrincipal('lambda.amazonaws.com'),
      managedPolicies: [
        iam.ManagedPolicy.fromAwsManagedPolicyName('service-role/AWSLambdaBasicExecutionRole')
      ],
      inlinePolicies: {
        S3Access: new iam.PolicyDocument({
          statements: [
            new iam.PolicyStatement({
              effect: iam.Effect.ALLOW,
              actions: ['s3:GetObject', 's3:PutObject', 's3:DeleteObject'],
              resources: [`${imageBucket.bucketArn}/*`]
            })
          ]
        }),
        DynamoDBAccess: new iam.PolicyDocument({
          statements: [
            new iam.PolicyStatement({
              effect: iam.Effect.ALLOW,
              actions: ['dynamodb:PutItem', 'dynamodb:GetItem', 'dynamodb:Query', 'dynamodb:UpdateItem', 'dynamodb:Scan'],
              resources: [productTable.tableArn]
            })
          ]
        }),
        BedrockAccess: new iam.PolicyDocument({
          statements: [
            new iam.PolicyStatement({
              effect: iam.Effect.ALLOW,
              actions: ['bedrock:InvokeModel'],
              resources: [
                'arn:aws:bedrock:*:*:inference-profile/global.anthropic.claude-sonnet-4-20250514-v1:0',
                'arn:aws:bedrock:*::foundation-model/anthropic.claude-sonnet-4-20250514-v1:0'
              ]
            })
          ]
        })
      }
    });

    // Upload handler Lambda
    const uploadHandler = new lambda.Function(this, `UploadHandler${suffix}`, {
      functionName: `upload-handler-${suffix}`,
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'index.handler',
      role: lambdaRole,
      code: lambda.Code.fromInline(`
const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');

const s3Client = new S3Client({});

exports.handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': 'http://localhost:3000',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS'
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  try {
    const body = JSON.parse(event.body);
    const { fileName, fileType } = body;
    
    if (!fileName || !fileType) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'fileName and fileType are required' })
      };
    }

    const key = \`raw-images/\${Date.now()}-\${fileName}\`;
    const command = new PutObjectCommand({
      Bucket: '${imageBucket.bucketName}',
      Key: key,
      ContentType: fileType
    });

    const uploadUrl = await getSignedUrl(s3Client, command, { expiresIn: 300 });
    
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ uploadUrl, key })
    };
  } catch (error) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: error.message })
    };
  }
};
      `),
      environment: {
        BUCKET_NAME: imageBucket.bucketName,
        TABLE_NAME: productTable.tableName
      }
    });

    // OCR processor Lambda
    const ocrProcessor = new lambda.Function(this, `OcrProcessor${suffix}`, {
      functionName: `ocr-processor-${suffix}`,
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'index.handler',
      role: lambdaRole,
      timeout: cdk.Duration.minutes(5),
      code: lambda.Code.fromInline(`
const { S3Client, GetObjectCommand } = require('@aws-sdk/client-s3');
const { DynamoDBClient, PutItemCommand, UpdateItemCommand } = require('@aws-sdk/client-dynamodb');
const { BedrockRuntimeClient, InvokeModelCommand } = require('@aws-sdk/client-bedrock-runtime');
const { randomUUID } = require('crypto');

const s3Client = new S3Client({});
const dynamoClient = new DynamoDBClient({});
const bedrockClient = new BedrockRuntimeClient({});

exports.handler = async (event) => {
  for (const record of event.Records) {
    const bucket = record.s3.bucket.name;
    const key = decodeURIComponent(record.s3.object.key.replace(/\\+/g, ' '));
    
    const productId = randomUUID();
    const timestamp = Date.now();
    
    try {
      // Update status to processing
      await dynamoClient.send(new PutItemCommand({
        TableName: process.env.TABLE_NAME,
        Item: {
          productId: { S: productId },
          timestamp: { N: timestamp.toString() },
          imageUrl: { S: \`s3://\${bucket}/\${key}\` },
          processingStatus: { S: 'processing' }
        }
      }));

      // Get image from S3
      const getObjectResponse = await s3Client.send(new GetObjectCommand({
        Bucket: bucket,
        Key: key
      }));
      
      const imageBytes = await getObjectResponse.Body.transformToByteArray();
      const base64Image = Buffer.from(imageBytes).toString('base64');

      // Call Bedrock Claude
      const prompt = \`Analyze this product image and extract the following information in JSON format:
{
  "productName": "string",
  "brand": "string", 
  "category": "string",
  "price": {"value": "number", "currency": "string"},
  "dimensions": {"length": "number", "width": "number", "height": "number", "unit": "string"},
  "weight": {"value": "number", "unit": "string"},
  "description": "string",
  "additionalSpecs": {}
}

Only return valid JSON, no additional text.\`;

      const bedrockResponse = await bedrockClient.send(new InvokeModelCommand({
        modelId: 'global.anthropic.claude-sonnet-4-20250514-v1:0',
        contentType: 'application/json',
        body: JSON.stringify({
          anthropic_version: 'bedrock-2023-05-31',
          max_tokens: 1000,
          messages: [{
            role: 'user',
            content: [{
              type: 'image',
              source: {
                type: 'base64',
                media_type: getObjectResponse.ContentType || 'image/jpeg',
                data: base64Image
              }
            }, {
              type: 'text',
              text: prompt
            }]
          }]
        })
      }));

      const responseBody = JSON.parse(new TextDecoder().decode(bedrockResponse.body));
      let extractedData;
      
      try {
        let responseText = responseBody.content[0].text;
        // Remove markdown code blocks if present
        responseText = responseText.replace(/\`\`\`json\\n?/g, '').replace(/\`\`\`\\n?/g, '').trim();
        extractedData = JSON.parse(responseText);
      } catch (parseError) {
        extractedData = { error: 'Failed to parse extracted data', rawResponse: responseBody.content[0].text };
      }

      // Update with extracted data
      await dynamoClient.send(new UpdateItemCommand({
        TableName: process.env.TABLE_NAME,
        Key: {
          productId: { S: productId },
          timestamp: { N: timestamp.toString() }
        },
        UpdateExpression: 'SET processingStatus = :status, extractedData = :data',
        ExpressionAttributeValues: {
          ':status': { S: 'complete' },
          ':data': { S: JSON.stringify(extractedData) }
        }
      }));

    } catch (error) {
      console.error('Error processing image:', error);
      
      // Update status to failed
      await dynamoClient.send(new UpdateItemCommand({
        TableName: process.env.TABLE_NAME,
        Key: {
          productId: { S: productId },
          timestamp: { N: timestamp.toString() }
        },
        UpdateExpression: 'SET processingStatus = :status, errorMessage = :error',
        ExpressionAttributeValues: {
          ':status': { S: 'failed' },
          ':error': { S: error.message }
        }
      }));
    }
  }
};
      `),
      environment: {
        BUCKET_NAME: imageBucket.bucketName,
        TABLE_NAME: productTable.tableName
      }
    });

    // Data retriever Lambda
    const dataRetriever = new lambda.Function(this, `DataRetriever${suffix}`, {
      functionName: `data-retriever-${suffix}`,
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'index.handler',
      role: lambdaRole,
      code: lambda.Code.fromInline(`
const { DynamoDBClient, ScanCommand, GetItemCommand } = require('@aws-sdk/client-dynamodb');

const dynamoClient = new DynamoDBClient({});

exports.handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': 'http://localhost:3000',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET, OPTIONS'
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  try {
    const pathParameters = event.pathParameters || {};
    
    if (pathParameters.id) {
      // Get specific product
      const parts = pathParameters.id.split('-');
      const productId = parts[0];
      const timestamp = parts[1];
      
      const response = await dynamoClient.send(new GetItemCommand({
        TableName: process.env.TABLE_NAME,
        Key: {
          productId: { S: productId },
          timestamp: { N: timestamp }
        }
      }));
      
      if (!response.Item) {
        return {
          statusCode: 404,
          headers,
          body: JSON.stringify({ error: 'Product not found' })
        };
      }
      
      const item = {
        productId: response.Item.productId.S,
        timestamp: parseInt(response.Item.timestamp.N),
        imageUrl: response.Item.imageUrl?.S,
        processingStatus: response.Item.processingStatus.S,
        extractedData: response.Item.extractedData?.S ? JSON.parse(response.Item.extractedData.S) : null,
        errorMessage: response.Item.errorMessage?.S
      };
      
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify(item)
      };
    } else {
      // Get all products
      const response = await dynamoClient.send(new ScanCommand({
        TableName: process.env.TABLE_NAME
      }));
      
      const items = response.Items.map(item => ({
        productId: item.productId.S,
        timestamp: parseInt(item.timestamp.N),
        imageUrl: item.imageUrl?.S,
        processingStatus: item.processingStatus.S,
        extractedData: item.extractedData?.S ? JSON.parse(item.extractedData.S) : null,
        errorMessage: item.errorMessage?.S
      }));
      
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify(items)
      };
    }
  } catch (error) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: error.message })
    };
  }
};
      `),
      environment: {
        TABLE_NAME: productTable.tableName
      }
    });

    // S3 event notification
    imageBucket.addEventNotification(
      s3.EventType.OBJECT_CREATED,
      new s3n.LambdaDestination(ocrProcessor),
      { prefix: 'raw-images/' }
    );

    // API Gateway
    const api = new apigateway.RestApi(this, `ProductOcrApi${suffix}`, {
      restApiName: `product-ocr-api-${suffix}`,
      defaultCorsPreflightOptions: {
        allowOrigins: ['http://localhost:3000'],
        allowMethods: ['GET', 'POST', 'OPTIONS'],
        allowHeaders: ['Content-Type', 'Authorization']
      }
    });

    // API endpoints
    const uploadIntegration = new apigateway.LambdaIntegration(uploadHandler);
    api.root.addResource('upload').addMethod('POST', uploadIntegration);

    const productsResource = api.root.addResource('products');
    const dataIntegration = new apigateway.LambdaIntegration(dataRetriever);
    productsResource.addMethod('GET', dataIntegration);
    productsResource.addResource('{id}').addMethod('GET', dataIntegration);

    // Outputs
    new cdk.CfnOutput(this, 'ApiUrl', {
      value: api.url,
      description: 'API Gateway URL'
    });

    new cdk.CfnOutput(this, 'BucketName', {
      value: imageBucket.bucketName,
      description: 'S3 Bucket Name'
    });

    new cdk.CfnOutput(this, 'TableName', {
      value: productTable.tableName,
      description: 'DynamoDB Table Name'
    });
  }
}
