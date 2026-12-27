import { NextRequest, NextResponse } from "next/server";
import { productController } from "@/controllers/product.controller";
import { handleApiError, readJsonBody } from "@/lib/utils/api-response";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") ?? undefined;
    const categoryId = searchParams.get("categoryId") ?? undefined;
    const statusParam = searchParams.get("status");
    const status =
      statusParam === "active" || statusParam === "inactive"
        ? statusParam
        : "all";

    const products = await productController.getAdminProducts({
      search,
      categoryId,
      status,
    });
    return NextResponse.json({ items: products });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await readJsonBody(request);
    const created = await productController.createProduct(body);
    return NextResponse.json({ item: created }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
