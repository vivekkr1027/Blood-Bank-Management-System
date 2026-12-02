import { NextResponse } from "next/server";
import { authorizeApiRequest } from "@/lib/auth";
import { appendAuditLog } from "@/lib/data-service";
import { getDemoDb } from "@/lib/demo-store";

function csvCell(val: unknown): string {
  const str = String(val ?? "");
  // Protect CSV formulas and quote embedded commas/newlines
  const safe = /^[=+\-@]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

export async function GET(request: Request) {
  const auth = await authorizeApiRequest(["admin"]);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(request.url);
  const dataset = searchParams.get("dataset") || "inventory";
  const db = getDemoDb();

  let csv = "";
  let filename = "hemalink-export.csv";

  if (dataset === "requests") {
    filename = "hemalink-requests-report.csv";
    const rows = [
      ["Request Code", "Hospital", "Blood Group", "Component", "Qty", "Allocated", "Urgency", "Status", "Required By"],
      ...db.requests.map((r) => [
        r.requestCode,
        r.hospitalName,
        r.bloodGroup,
        r.component,
        r.quantityUnits,
        r.allocatedUnits,
        r.urgency,
        r.status,
        r.requiredBy,
      ]),
    ];
    csv = rows.map((row) => row.map(csvCell).join(",")).join("\n");
  } else if (dataset === "audit") {
    filename = "hemalink-audit-log.csv";
    const rows = [
      ["Timestamp", "Actor", "Role", "Action", "Entity Type", "Entity ID", "Summary"],
      ...db.auditLogs.map((l) => [
        l.createdAt,
        l.actorName,
        l.actorRole,
        l.action,
        l.entityType,
        l.entityId,
        l.summary,
      ]),
    ];
    csv = rows.map((row) => row.map(csvCell).join(",")).join("\n");
  } else {
    filename = "hemalink-inventory-report.csv";
    // Controlled export: explicitly omits donorId / donor personal details
    const rows = [
      ["Unit Code", "Blood Group", "Component", "Volume (mL)", "Collection Date", "Expiry Date", "Screening", "Status", "Center", "Storage Location"],
      ...db.inventory.map((u) => [
        u.unitCode,
        u.bloodGroup,
        u.component,
        u.volumeMl,
        u.collectionDate,
        u.expiryDate,
        u.screeningStatus,
        u.status,
        u.centerName,
        u.storageLocation,
      ]),
    ];
    csv = rows.map((row) => row.map(csvCell).join(",")).join("\n");
  }

  appendAuditLog(
    auth.user,
    "CONTROLLED_EXPORT_DOWNLOADED",
    "report",
    dataset,
    `Exported controlled CSV report (${dataset}, donor PII excluded).`
  );

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
