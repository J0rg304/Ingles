import { NextResponse } from "next/server";
import { getActiveProviderInfo } from "@/lib/ai";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(getActiveProviderInfo());
}
