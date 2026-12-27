// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "@/app/api/enquiries/route";
import { enquiryController } from "@/controllers/enquiry.controller";
import { handleApiError, readJsonBody } from "@/lib/utils/api-response";
import { NotFoundError } from "@/lib/utils/errors";

describe("API responses", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("does not send internal error text to the caller", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const response = handleApiError(
      new Error('column "secret_notes" of relation "inquiries" does not exist')
    );
    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain("secret_notes");
    expect(log).toHaveBeenCalled();
  });

  it("answers malformed JSON with 400 and a missing record with 404", async () => {
    const request = new Request("http://localhost/api", {
      method: "POST",
      body: "{not json",
    });
    const error = await readJsonBody(request).catch((e: unknown) => e);
    expect(handleApiError(error).status).toBe(400);
    expect(handleApiError(new NotFoundError("Enquiry not found.")).status).toBe(404);
  });

  it("rate limits by the address the proxy added, not one the client sent", async () => {
    const submit = vi
      .spyOn(enquiryController, "handlePublicSubmission")
      .mockRejectedValue(new NotFoundError("stop here"));
    await POST(
      new NextRequest("http://localhost/api/enquiries", {
        method: "POST",
        body: "{}",
        headers: { "x-forwarded-for": "1.2.3.4, 203.0.113.7" },
      })
    );
    expect(submit).toHaveBeenCalledWith({}, "203.0.113.7");
  });
});
