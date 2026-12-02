import { NextResponse } from "next/server";
import { z } from "zod";
import { authorizeApiRequest } from "@/lib/auth";
import { appendAuditLog } from "@/lib/data-service";
import { getDemoDb, persistDemoDb } from "@/lib/demo-store";
import { dispatchSafeNotification } from "@/lib/notifications";
import type { AppointmentRecord } from "@/lib/types";

const CreateAppointmentSchema = z.object({
  centerId: z.string().min(1, "Please select a donation center or drive."),
  componentPreference: z.enum(["WB", "RBC", "PLT", "FFP", "CRYO"]).default("WB"),
  scheduledDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Please pick a valid appointment date."),
  timeSlot: z.string().min(4, "Please select a time slot.").max(20),
  notes: z.string().max(300).optional(),
});

const UpdateAppointmentSchema = z.object({
  appointmentId: z.string().min(1),
  action: z.enum(["reschedule", "cancel", "send_reminder"]),
  scheduledDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  timeSlot: z.string().min(4).max(20).optional(),
  centerId: z.string().optional(),
});

export async function POST(request: Request) {
  const auth = await authorizeApiRequest(["donor", "staff", "admin"]);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json();
  const parsed = CreateAppointmentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid appointment details." },
      { status: 400 }
    );
  }

  const db = getDemoDb();
  const center = db.centers.find((c) => c.id === parsed.data.centerId && c.isActive);
  if (!center) {
    return NextResponse.json({ error: "Selected center is unavailable." }, { status: 404 });
  }

  const today = new Date().toISOString().slice(0, 10);
  if (parsed.data.scheduledDate < today) {
    return NextResponse.json(
      { error: "Appointment date cannot be in the past." },
      { status: 400 }
    );
  }

  const nowIso = new Date().toISOString();
  const appt: AppointmentRecord = {
    id: `appt-${Date.now()}`,
    donorId: auth.user.id,
    donorName: auth.user.fullName,
    centerId: center.id,
    centerName: center.name,
    componentPreference: parsed.data.componentPreference,
    scheduledDate: parsed.data.scheduledDate,
    timeSlot: parsed.data.timeSlot,
    status: "confirmed",
    reminderSent: false,
    notes: parsed.data.notes?.trim() || undefined,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  db.appointments.unshift(appt);
  center.bookedCount = (center.bookedCount ?? 0) + 1;
  persistDemoDb(db);

  appendAuditLog(
    auth.user,
    "APPOINTMENT_BOOKED",
    "appointment",
    appt.id,
    `Booked donation appointment at ${center.name} for ${appt.scheduledDate} ${appt.timeSlot}.`
  );

  if (auth.user.consentCommunications) {
    await dispatchSafeNotification({
      recipientUserId: auth.user.id,
      recipientRole: "donor",
      preferredChannel: auth.user.preferredChannel,
      category: "appointment",
      title: "Donation appointment confirmed",
      safePreviewText: `Visit scheduled at ${center.name} on ${appt.scheduledDate} at ${appt.timeSlot}.`,
    });
  }

  return NextResponse.json({ ok: true, appointment: appt }, { status: 201 });
}

export async function PATCH(request: Request) {
  const auth = await authorizeApiRequest(["donor", "staff", "admin"]);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json();
  const parsed = UpdateAppointmentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid update payload." },
      { status: 400 }
    );
  }

  const db = getDemoDb();
  const appt = db.appointments.find((a) => a.id === parsed.data.appointmentId);
  if (!appt) {
    return NextResponse.json({ error: "Appointment not found." }, { status: 404 });
  }

  if (auth.user.role === "donor" && appt.donorId !== auth.user.id) {
    return NextResponse.json({ error: "You can only manage your own appointments." }, { status: 403 });
  }

  if (parsed.data.action === "cancel") {
    appt.status = "cancelled";
    appt.updatedAt = new Date().toISOString();
    persistDemoDb(db);

    appendAuditLog(
      auth.user,
      "APPOINTMENT_CANCELLED",
      "appointment",
      appt.id,
      `Cancelled appointment at ${appt.centerName}.`
    );

    await dispatchSafeNotification({
      recipientUserId: appt.donorId,
      recipientRole: "donor",
      preferredChannel: auth.user.preferredChannel,
      category: "appointment",
      title: "Appointment cancelled",
      safePreviewText: `Your visit on ${appt.scheduledDate} at ${appt.centerName} has been cancelled.`,
    });

    return NextResponse.json({ ok: true, appointment: appt });
  }

  if (parsed.data.action === "send_reminder") {
    appt.reminderSent = true;
    appt.updatedAt = new Date().toISOString();
    persistDemoDb(db);

    await dispatchSafeNotification({
      recipientUserId: appt.donorId,
      recipientRole: "donor",
      preferredChannel: auth.user.preferredChannel,
      category: "appointment",
      title: "Appointment reminder",
      safePreviewText: `Reminder: upcoming visit at ${appt.centerName} on ${appt.scheduledDate} at ${appt.timeSlot}.`,
    });

    return NextResponse.json({ ok: true, appointment: appt });
  }

  // Reschedule
  if (!parsed.data.scheduledDate || !parsed.data.timeSlot) {
    return NextResponse.json(
      { error: "Please select both a new date and time slot." },
      { status: 400 }
    );
  }

  const today = new Date().toISOString().slice(0, 10);
  if (parsed.data.scheduledDate < today) {
    return NextResponse.json({ error: "New date cannot be in the past." }, { status: 400 });
  }

  if (parsed.data.centerId) {
    const newCenter = db.centers.find((c) => c.id === parsed.data.centerId && c.isActive);
    if (!newCenter) {
      return NextResponse.json({ error: "Selected center is unavailable." }, { status: 404 });
    }
    appt.centerId = newCenter.id;
    appt.centerName = newCenter.name;
  }

  appt.scheduledDate = parsed.data.scheduledDate;
  appt.timeSlot = parsed.data.timeSlot;
  appt.status = "confirmed";
  appt.updatedAt = new Date().toISOString();
  persistDemoDb(db);

  appendAuditLog(
    auth.user,
    "APPOINTMENT_RESCHEDULED",
    "appointment",
    appt.id,
    `Rescheduled appointment to ${appt.scheduledDate} ${appt.timeSlot}.`
  );

  await dispatchSafeNotification({
    recipientUserId: appt.donorId,
    recipientRole: "donor",
    preferredChannel: auth.user.preferredChannel,
    category: "appointment",
    title: "Appointment rescheduled",
    safePreviewText: `Updated visit at ${appt.centerName}: ${appt.scheduledDate} at ${appt.timeSlot}.`,
  });

  return NextResponse.json({ ok: true, appointment: appt });
}
