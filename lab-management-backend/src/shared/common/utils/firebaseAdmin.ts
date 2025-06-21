import * as admin from 'firebase-admin';

let firebaseApp: admin.app.App;

export function initializeFirebaseAdmin(): admin.app.App {
  if (firebaseApp) return firebaseApp;

  const credentialJson = process.env.FIREBASE_ADMIN_CREDENTIAL;

  if (!credentialJson) {
    throw new Error('FIREBASE_ADMIN_CREDENTIAL is missing');
  }

  let serviceAccount: any;
  try {
    serviceAccount = JSON.parse(credentialJson);
    // 🔥 Fix private_key formatting issue
    if (serviceAccount.private_key) {
      serviceAccount.private_key = serviceAccount.private_key.replace(/\\n/g, '\n');
    }
  } catch (err) {
    throw new Error('Failed to parse FIREBASE_ADMIN_CREDENTIAL: ' + (err as any).message);
  }

  firebaseApp = admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    storageBucket: process.env.FIREBASE_STORAGE_BUCKET || `${serviceAccount.project_id}.appspot.com`,
  });

  return firebaseApp;
}
