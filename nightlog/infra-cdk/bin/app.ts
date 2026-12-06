#!/usr/bin/env node
import * as cdk from 'aws-cdk-lib';
import { NightlogStack } from '../lib/nightlog-stack';
const app = new cdk.App();
new NightlogStack(app, 'NightlogStack', {
  env: { account: process.env.CDK_DEFAULT_ACCOUNT, region: process.env.CDK_DEFAULT_REGION },
});
