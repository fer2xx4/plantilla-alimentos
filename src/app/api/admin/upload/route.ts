import { requireAdminSession } from "@/lib/auth";
import { handleApiError, HttpError, jsonOk } from "@/lib/http";
import { getStorageProvider } from "@/lib/storage";

export async function POST(request: Request) {
  try {
    await requireAdminSession();
    const formData = await request.formData();
    const file = formData.get("file");
    const folderEntry = formData.get("folder");
    const folder = typeof folderEntry === "string" ? folderEntry : "products";

    if (!(file instanceof File)) {
      throw new HttpError("Debes adjuntar un archivo de imagen.", 400);
    }

    try {
      const result = await getStorageProvider().saveImage(file, folder);
      return jsonOk(result, 201);
    } catch (uploadError) {
      throw new HttpError(
        uploadError instanceof Error
          ? uploadError.message
          : "No se pudo guardar la imagen.",
        400
      );
    }
  } catch (error) {
    return handleApiError(error);
  }
}
