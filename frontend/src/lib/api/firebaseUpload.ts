/*import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { storage, auth } from "../firebaseClient";
import { v4 as uuidv4 } from "uuid";


export const uploadRadiologyImage = async (
  file: File,
  labId: string,
  testId: string
): Promise<string> => {
  const user = auth.currentUser;
  if (!user) {
    throw new Error("User must be authenticated to upload files");
  }

  const fileExtension = file.name.split(".").pop();
  const uniqueFileName = `${uuidv4()}.${fileExtension}`;
  const path = `radiology/${labId}/${testId}/${uniqueFileName}`;
  const storageRef = ref(storage, path);

  const metadata = {
    contentType: file.type,
    customMetadata: {
      uploadedBy: user.uid,
      labId,
      testId,
      originalName: file.name,
      uploadedAt: new Date().toISOString(),
    },
  };

  try {
    const snapshot = await uploadBytes(storageRef, file, metadata);
    const downloadURL = await getDownloadURL(snapshot.ref);
    return downloadURL;
  } catch (error: any) {
    console.error("Firebase upload error:", error);
    if (error.code === "storage/unauthorized") {
      throw new Error("You don't have permission to upload files");
    } else if (error.code === "storage/retry-limit-exceeded") {
      throw new Error("Network error. Please check your connection");
    } else {
      throw new Error("File upload failed. Please try again.");
    }
  }
};
*/