import { NextRequest, NextResponse } from "next/server";
import { authService } from "@/services/auth.service";
import { storageService } from "@/services/storage.service";
import { handleApiError } from "@/lib/utils/api-response";

export async function POST(request: NextRequest) {
  try {
    await authService.requireAdminApi();
    const formData = await request.formData().catch(() => null);
    const file = formData?.get("file");
    const folderRaw = formData?.get("folder");
    const folder =
      folderRaw === "categories" || folderRaw === "brand"
        ? folderRaw
        : "products";

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please attach a valid image file." },
        { status: 400 }
      );
    }

    const uploaded = await storageService.uploadProductImage(file, folder);
    return NextResponse.json(uploaded, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    await authService.requireAdminApi();
    const body = (await request.json().catch(() => null)) as {
      path?: string;
    } | null;
    if (!body?.path) {
      return NextResponse.json(
        { error: "Storage object path is required." },
        { status: 400 }
      );
    }
    await storageService.deleteProductImage(body.path);
    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
