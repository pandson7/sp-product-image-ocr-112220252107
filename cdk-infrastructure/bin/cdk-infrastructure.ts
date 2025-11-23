#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { ProductImageOcrStack112220252107 } from '../lib/cdk-infrastructure-stack';

const app = new cdk.App();
new ProductImageOcrStack112220252107(app, 'ProductImageOcrStack112220252107', {
  env: { 
    account: process.env.CDK_DEFAULT_ACCOUNT, 
    region: process.env.CDK_DEFAULT_REGION 
  },
});
