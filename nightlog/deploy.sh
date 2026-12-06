#!/usr/bin/env bash
# Deploys Nightlog to AWS Learner Lab. Run in AWS CloudShell: bash deploy.sh
set -euo pipefail
cd "$(dirname "$0")"
REGION=${AWS_REGION:-${AWS_DEFAULT_REGION:-$(aws configure get region 2>/dev/null || true)}}
REGION=${REGION:-us-east-1}
export AWS_DEFAULT_REGION=$REGION
ACCT=$(aws sts get-caller-identity --query Account --output text)
ROLE=arn:aws:iam::$ACCT:role/LabRole
CODE_BUCKET=nightlog-code-$ACCT-$REGION
STACK=nightlog
KEY=lambda-$(date +%s).zip
echo "Region $REGION, account $ACCT"

# a previously failed stack must be deleted before it can be recreated
STATUS=$(aws cloudformation describe-stacks --stack-name "$STACK" --query 'Stacks[0].StackStatus' --output text 2>/dev/null || true)
if [ "$STATUS" = ROLLBACK_COMPLETE ]; then
  echo "Removing failed stack from the last attempt..."
  aws cloudformation delete-stack --stack-name "$STACK"
  aws cloudformation wait stack-delete-complete --stack-name "$STACK"
fi

if ! aws s3api head-bucket --bucket "$CODE_BUCKET" 2>/dev/null; then
  if [ "$REGION" = us-east-1 ]; then aws s3api create-bucket --bucket "$CODE_BUCKET" >/dev/null
  else aws s3api create-bucket --bucket "$CODE_BUCKET" --create-bucket-configuration LocationConstraint="$REGION" >/dev/null; fi
fi

rm -rf build && mkdir build
zip -qj build/lambda.zip backend/handler.mjs backend/logic.mjs web/index.html
aws s3 cp build/lambda.zip "s3://$CODE_BUCKET/$KEY" --only-show-errors

aws cloudformation deploy --template-file aws/template.yaml --stack-name "$STACK" \
  --parameter-overrides LabRoleArn="$ROLE" CodeBucket="$CODE_BUCKET" CodeKey="$KEY"

URL=$(aws cloudformation describe-stacks --stack-name "$STACK" --query "Stacks[0].Outputs[?OutputKey=='SiteUrl'].OutputValue" --output text)
echo; echo "Done. Open: $URL"
