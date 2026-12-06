# Nightlog

Daily sleep log with trends and rule-based tips.

## Run locally (no AWS)
cd local && node server.mjs   -> http://localhost:3000

## Deploy to AWS Learner Lab (uses CloudShell)
1. Start the lab, open the AWS console, open CloudShell (top bar).
2. Actions > Upload file > nightlog.zip
3. unzip nightlog.zip && cd nightlog && bash deploy.sh
4. Open the printed URL, create an account (check your email, spam too).

Resources: API Gateway HTTP API (public HTTPS URL, JWT authorizer on /entries, throttled), Lambda (serves the page and the API;
uses existing LabRole because Learner Lab cannot create IAM roles), Cognito user pool (auth), DynamoDB (data).
CloudFront is not used: Learner Lab denies cloudfront:CreateOriginAccessControl.
Re-run `bash deploy.sh` after any code change. Remove everything: aws cloudformation delete-stack --stack-name nightlog


## infra-cdk/
CDK version for a normal AWS account. It will NOT work in Learner Lab (CDK bootstrap creates IAM roles).
