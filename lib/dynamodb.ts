import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { fromWebToken } from "@aws-sdk/credential-providers";

// ── Single table (Vercel-provisioned) ─────────────────────────────────────────
// Both SecurityRules and ScanResults data live in this one table using
// a PK prefix pattern:  RULE#<id>  |  SCAN#<uuid>
export const MAIN_TABLE = process.env.DYNAMODB_TABLE_NAME ?? "aws-dynamodb-charcoal-lever";

// Keep these exports so existing imports don't break — both point to MAIN_TABLE
export const TABLE_NAME         = MAIN_TABLE;
export const SCAN_RESULTS_TABLE = MAIN_TABLE;

// ── Credential builder ────────────────────────────────────────────────────────
function buildClient(): DynamoDBClient {
  const region = process.env.AWS_REGION ?? "us-east-1";

  // 1. Real static IAM keys (non-placeholder)
  const keyId  = process.env.AWS_ACCESS_KEY_ID;
  const secret = process.env.AWS_SECRET_ACCESS_KEY;
  if (keyId && secret && !keyId.startsWith("REPLACE_") && keyId.length > 8) {
    return new DynamoDBClient({
      region,
      credentials: { accessKeyId: keyId, secretAccessKey: secret, sessionToken: process.env.AWS_SESSION_TOKEN },
    });
  }

  // 2. OIDC web identity → STS AssumeRoleWithWebIdentity (local dev + Vercel)
  const oidcToken = process.env.VERCEL_OIDC_TOKEN;
  const roleArn   = process.env.AWS_ROLE_ARN;
  if (oidcToken && roleArn) {
    return new DynamoDBClient({
      region,
      credentials: fromWebToken({ roleArn, webIdentityToken: oidcToken, roleSessionName: "vendor-risk-local", clientConfig: { region } }),
    });
  }

  // 3. SDK default chain
  return new DynamoDBClient({ region });
}

export const dynamoClient = buildClient();
