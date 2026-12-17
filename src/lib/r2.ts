import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
  type GetObjectCommandOutput,
} from "@aws-sdk/client-s3";

interface R2Config {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
}

let client: S3Client | null = null;

function getConfig(): R2Config {
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const bucket = process.env.R2_BUCKET_NAME;
  if (!accountId || !accessKeyId || !secretAccessKey || !bucket) {
    throw new Error("R2 is not configured (R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME)");
  }
  return { accountId, accessKeyId, secretAccessKey, bucket };
}

function getClient(config: R2Config): S3Client {
  client ??= new S3Client({
    region: "auto", // Required by the SDK, not used by R2
    endpoint: `https://${config.accountId}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId: config.accessKeyId, secretAccessKey: config.secretAccessKey },
    // Only send checksums when the operation needs them; R2 doesn't support every default one.
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  });
  return client;
}

export async function uploadToR2(key: string, body: Uint8Array, contentType: string): Promise<void> {
  const config = getConfig();
  await getClient(config).send(
    new PutObjectCommand({ Bucket: config.bucket, Key: key, Body: body, ContentType: contentType }),
  );
}

export async function getFromR2(key: string): Promise<GetObjectCommandOutput> {
  const config = getConfig();
  return getClient(config).send(new GetObjectCommand({ Bucket: config.bucket, Key: key }));
}

export async function deleteFromR2(key: string): Promise<void> {
  const config = getConfig();
  await getClient(config).send(new DeleteObjectCommand({ Bucket: config.bucket, Key: key }));
}
