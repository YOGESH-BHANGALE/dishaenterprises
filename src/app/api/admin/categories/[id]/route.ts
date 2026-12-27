import { NextRequest, NextResponse } from "next/server";
import { categoryController } from "@/controllers/category.controller";
import { handleApiError, readJsonBody } from "@/lib/utils/api-response";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await readJsonBody(request);
    const updated = await categoryController.updateCategory(id, body);
    return NextResponse.json({ item: updated });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    await categoryController.deleteCategory(id);
    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
