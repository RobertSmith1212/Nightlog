import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand, QueryCommand, DeleteCommand } from '@aws-sdk/lib-dynamodb';

import { readFileSync } from 'node:fs';
import { validate, insights } from './logic.mjs';

const db = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const TABLE = process.env.TABLE;
const res = (code, body) => ({ statusCode: code, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

const PAGE = readFileSync(new URL('./index.html', import.meta.url), 'utf8');

export const handler = async (event) => {
  if (event.routeKey === 'GET /') return { statusCode: 200, headers: { 'content-type': 'text/html; charset=utf-8' }, body: PAGE };
  if (event.routeKey === 'GET /config.json') return res(200, { api: '', clientId: process.env.CLIENT_ID, region: process.env.AWS_REGION });
  const uid = event.requestContext.authorizer.jwt.claims.sub;
  try {
    if (event.routeKey === 'PUT /entries') {
      const e = validate(JSON.parse(event.body || '{}'));
      if (typeof e === 'string') return res(400, { error: e });
      await db.send(new PutCommand({ TableName: TABLE, Item: { pk: uid, sk: e.date, ...e } }));
      return res(200, e);
    }
    if (event.routeKey === 'GET /entries') {
      const r = await db.send(new QueryCommand({
        TableName: TABLE, KeyConditionExpression: 'pk = :p', ExpressionAttributeValues: { ':p': uid },
        ScanIndexForward: false, Limit: 30,
      }));
      const entries = (r.Items || []).map(({ pk, sk, ...e }) => e).reverse();
      return res(200, { entries, insights: insights(entries) });
    }
    if (event.routeKey === 'DELETE /entries/{date}') {
      await db.send(new DeleteCommand({ TableName: TABLE, Key: { pk: uid, sk: event.pathParameters.date } }));
      return res(200, { ok: true });
    }
    return res(404, { error: 'Not found' });
  } catch (err) {
    console.error(err);
    return res(500, { error: 'Something went wrong. Try again.' });
  }
};
