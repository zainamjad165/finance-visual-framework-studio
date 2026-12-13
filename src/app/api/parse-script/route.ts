import { NextResponse } from "next/server";
import { parseFinanceScript } from "@/lib/ai";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Please submit a valid finance script." }, { status: 400 });
  }

  if (
    typeof body !== "object" ||
    body === null ||
    !("script" in body) ||
    typeof body.script !== "string" ||
    body.script.trim().length < 10 ||
    body.script.length > 10_000
  ) {
    return NextResponse.json(
      { error: "Script must be between 10 and 10,000 characters." },
      { status: 400 },
    );
  }

  try {
    return NextResponse.json(await parseFinanceScript(body.script.trim()));
  } catch (error) {
    console.error("Finance script parsing failed:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Framework parsing failed." },
      { status: 502 },
    );
  }
}
