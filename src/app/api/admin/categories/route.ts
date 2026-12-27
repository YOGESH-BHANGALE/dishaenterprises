import { NextRequest, NextResponse } from "next/server";
import { categoryController } from "@/controllers/category.controller";
import { handleApiError, readJsonBody } from "@/lib/utils/api-response";

export async function GET() {
  try {
    const categories = await categoryController.getAdminCategories();
    return NextResponse.json({ items: categories });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await readJsonBody(request);
    const created = await categoryController.createCategory(body);
    return NextResponse.json({ item: created }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
