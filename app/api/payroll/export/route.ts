import { NextRequest, NextResponse } from "next/server";
import { getPayrollSourceData } from "@/lib/payroll-data";
import { buildPayrollCsvString, buildPayrollPreview, parsePayrollRange } from "@/lib/payroll-engine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const range = parsePayrollRange({
    from: request.nextUrl.searchParams.get("from"),
    to: request.nextUrl.searchParams.get("to"),
    range: request.nextUrl.searchParams.get("range"),
  });
  const format = request.nextUrl.searchParams.get("format") ?? "csv";

  if (!range) {
    return NextResponse.json(
      { error: "A valid payroll date range is required." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const data = await getPayrollSourceData(range);
    const preview = buildPayrollPreview(data, range);

    if (format === "json") {
      return NextResponse.json(preview, {
        headers: { "Cache-Control": "no-store" },
      });
    }

    const csv = buildPayrollCsvString(preview.rows);

    return new NextResponse(csv, {
      headers: {
        "Cache-Control": "no-store",
        "Content-Disposition": `attachment; filename="${preview.filename}"`,
        "Content-Type": "text/csv; charset=utf-8",
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Payroll export failed.",
      },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}
