import mongoose from 'mongoose';
import { env } from './env.ts';

let isMongoConnected = false;

function normalizeMongoUri(raw: string): { uri: string | null; warning?: string } {
  let trimmed = raw.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    trimmed = trimmed.slice(1, -1).trim();
  }

  if (!trimmed) {
    return { uri: null };
  }

  if (/<(db_)?password>/i.test(trimmed) || /<username>/i.test(trimmed)) {
    return {
      uri: null,
      warning:
        'MONGODB_URI still contains placeholder tags (<username> or <password>). Update MONGODB_URI in Settings -> Secrets with your real Atlas credentials.',
    };
  }

  const schemeMatch = /^(mongodb(?:\+srv)?:\/\/)(.+)$/i.exec(trimmed);
  if (!schemeMatch) {
    return {
      uri: null,
      warning: 'MONGODB_URI must start with mongodb:// or mongodb+srv://.',
    };
  }

  const scheme = schemeMatch[1];
  const rest = schemeMatch[2];
  const slashIndex = rest.indexOf('/');
  const authority = slashIndex === -1 ? rest : rest.slice(0, slashIndex);
  const pathAndQuery = slashIndex === -1 ? '' : rest.slice(slashIndex);

  // Re-encode username/password safely if the password contains unencoded special chars (e.g. @, :, #, %)
  const atIndex = authority.lastIndexOf('@');
  if (atIndex !== -1) {
    const credentials = authority.slice(0, atIndex);
    const host = authority.slice(atIndex + 1);
    const colonIndex = credentials.indexOf(':');
    if (colonIndex !== -1) {
      const rawUser = credentials.slice(0, colonIndex);
      const rawPass = credentials.slice(colonIndex + 1);
      const safeDecode = (val: string) => {
        try {
          return decodeURIComponent(val);
        } catch {
          return val;
        }
      };
      const encodedUser = encodeURIComponent(safeDecode(rawUser));
      const encodedPass = encodeURIComponent(safeDecode(rawPass));
      return { uri: `${scheme}${encodedUser}:${encodedPass}@${host}${pathAndQuery}` };
    }
  }

  return { uri: trimmed };
}

export async function connectDatabase(): Promise<boolean> {
  if (!env.mongodbUri) {
    isMongoConnected = false;
    return false;
  }

  const normalized = normalizeMongoUri(env.mongodbUri);
  if (!normalized.uri) {
    isMongoConnected = false;
    if (normalized.warning) {
      console.warn(normalized.warning, 'Using local persistent store.');
    }
    return false;
  }

  try {
    await mongoose.connect(normalized.uri, {
      serverSelectionTimeoutMS: 6000,
    });
    isMongoConnected = true;
    console.log('Connected to MongoDB Atlas.');
    return true;
  } catch (err) {
    isMongoConnected = false;
    const message = err instanceof Error ? err.message : String(err);
    if (/bad auth|authentication failed/i.test(message)) {
      console.warn(
        'MongoDB Atlas authentication failed. Check that MONGODB_URI in Settings -> Secrets uses a valid Database Access username and password (without angle brackets) and has Read/Write access. Using local persistent store until updated.',
      );
    } else {
      console.warn(
        `MongoDB connection unavailable (${message}). Using local persistent store.`,
      );
    }
    return false;
  }
}

export function isUsingMongo(): boolean {
  return isMongoConnected && mongoose.connection.readyState === 1;
}
