import { NextResponse } from "next/server";
import type { ApiErrorCode, ApiFailure, ApiSuccess } from "@/modules/shared/types";

export function apiOk<T>(data: T, status = 200) {
  const payload: ApiSuccess<T> = {
    ok: true,
    data
  };
  return NextResponse.json(payload, { status });
}

export function apiError(
  code: ApiErrorCode,
  message: string,
  retryHint: string,
  status = 400
) {
  const payload: ApiFailure = {
    ok: false,
    error: {
      code,
      message,
      retryHint
    }
  };
  return NextResponse.json(payload, { status });
}
