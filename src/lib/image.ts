const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

export function imageFileError(file: File): string | null {
  if (!file.type.startsWith("image/")) return "Choose an image file.";
  if (file.size > MAX_IMAGE_BYTES) return "Choose an image smaller than 10 MB.";
  if (file.size === 0) return "This image file is empty.";
  return null;
}

export function readImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const error = imageFileError(file);
    if (error) {
      reject(new Error(error));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read this image."));
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("Could not read this image."));
    };
    reader.readAsDataURL(file);
  });
}
