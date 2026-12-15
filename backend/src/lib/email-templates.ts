/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

function baseLayout(title: string, body: string): string {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 0;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border-radius:8px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.06);">
          <!-- Header -->
          <tr>
            <td style="background-color:#0d9488;padding:24px 32px;text-align:center;">
              <h1 style="margin:0;color:#ffffff;font-size:24px;font-weight:700;letter-spacing:0.5px;">PT Clinic</h1>
              <p style="margin:4px 0 0;color:#ccfbf1;font-size:13px;">Multi-Specialty Physiotherapy</p>
            </td>
          </tr>
          <!-- Body -->
          <tr>
            <td style="padding:32px;">
              ${body}
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="background-color:#f9fafb;padding:20px 32px;border-top:1px solid #e5e7eb;">
              <p style="margin:0 0 8px;color:#6b7280;font-size:12px;text-align:center;">
                This is an automated message from PT Clinic. Please do not reply to this email.
              </p>
              <p style="margin:0;color:#9ca3af;font-size:11px;text-align:center;">
                &copy; ${new Date().getFullYear()} PT Clinic. All rights reserved.
                <br/>
                <a href="#" style="color:#9ca3af;text-decoration:underline;">Unsubscribe</a> from these notifications.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function infoRow(label: string, value: string): string {
  return `
    <tr>
      <td style="padding:8px 12px;color:#6b7280;font-size:14px;border-bottom:1px solid #f3f4f6;width:140px;vertical-align:top;">${label}</td>
      <td style="padding:8px 12px;color:#111827;font-size:14px;border-bottom:1px solid #f3f4f6;font-weight:500;">${value}</td>
    </tr>`;
}

function detailsTable(rows: string): string {
  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f9fafb;border-radius:6px;border:1px solid #e5e7eb;margin:16px 0 24px;">
      ${rows}
    </table>`;
}

export function appointmentConfirmationEmail(
  patientName: string,
  doctorName: string,
  date: string,
  time: string,
  type: string,
  fees: number
): string {
  const typeLabel = type === 'telehealth' ? 'Telehealth (Video)' : 'In-Person';
  const feesLabel = fees === 0 ? 'Covered by bundle' : `₹${fees}`;

  const body = `
    <h2 style="margin:0 0 8px;color:#111827;font-size:20px;">Appointment Confirmed</h2>
    <p style="margin:0 0 20px;color:#4b5563;font-size:15px;line-height:1.6;">
      Hello <strong>${patientName}</strong>, your appointment has been successfully booked. Here are the details:
    </p>
    ${detailsTable(
      infoRow('Doctor', `Dr. ${doctorName}`) +
      infoRow('Date', date) +
      infoRow('Time', time) +
      infoRow('Type', typeLabel) +
      infoRow('Fees', feesLabel)
    )}
    <p style="margin:0 0 12px;color:#4b5563;font-size:14px;line-height:1.5;">
      Please arrive 10 minutes before your scheduled time. If you need to reschedule or cancel, please do so at least 24 hours in advance.
    </p>
    <div style="text-align:center;margin:24px 0 8px;">
      <a href="#" style="display:inline-block;background-color:#0d9488;color:#ffffff;text-decoration:none;padding:12px 32px;border-radius:6px;font-size:14px;font-weight:600;">View Appointment</a>
    </div>`;

  return baseLayout('Appointment Confirmed - PT Clinic', body);
}

export function appointmentCancelledEmail(
  patientName: string,
  doctorName: string,
  date: string,
  time: string,
  reason?: string
): string {
  const reasonHtml = reason
    ? `<p style="margin:16px 0 0;color:#4b5563;font-size:14px;line-height:1.5;"><strong>Reason:</strong> ${reason}</p>`
    : '';

  const body = `
    <h2 style="margin:0 0 8px;color:#111827;font-size:20px;">Appointment Cancelled</h2>
    <p style="margin:0 0 20px;color:#4b5563;font-size:15px;line-height:1.6;">
      Hello <strong>${patientName}</strong>, we're writing to inform you that your appointment has been cancelled.
    </p>
    ${detailsTable(
      infoRow('Doctor', `Dr. ${doctorName}`) +
      infoRow('Date', date) +
      infoRow('Time', time) +
      infoRow('Status', '<span style="color:#dc2626;font-weight:600;">Cancelled</span>')
    )}
    ${reasonHtml}
    <p style="margin:16px 0 12px;color:#4b5563;font-size:14px;line-height:1.5;">
      If you'd like to book a new appointment, you can do so through the PT Clinic portal.
    </p>
    <div style="text-align:center;margin:24px 0 8px;">
      <a href="#" style="display:inline-block;background-color:#0d9488;color:#ffffff;text-decoration:none;padding:12px 32px;border-radius:6px;font-size:14px;font-weight:600;">Book New Appointment</a>
    </div>`;

  return baseLayout('Appointment Cancelled - PT Clinic', body);
}

export function appointmentReminderEmail(
  patientName: string,
  doctorName: string,
  date: string,
  time: string,
  type: string
): string {
  const typeLabel = type === 'telehealth' ? 'Telehealth (Video)' : 'In-Person';

  const body = `
    <h2 style="margin:0 0 8px;color:#111827;font-size:20px;">Appointment Reminder</h2>
    <p style="margin:0 0 20px;color:#4b5563;font-size:15px;line-height:1.6;">
      Hello <strong>${patientName}</strong>, this is a reminder for your upcoming appointment.
    </p>
    ${detailsTable(
      infoRow('Doctor', `Dr. ${doctorName}`) +
      infoRow('Date', date) +
      infoRow('Time', time) +
      infoRow('Type', typeLabel)
    )}
    <p style="margin:0 0 12px;color:#4b5563;font-size:14px;line-height:1.5;">
      Please ensure you arrive on time. If you need to cancel or reschedule, please do so at least 24 hours in advance.
    </p>
    <div style="text-align:center;margin:24px 0 8px;">
      <a href="#" style="display:inline-block;background-color:#0d9488;color:#ffffff;text-decoration:none;padding:12px 32px;border-radius:6px;font-size:14px;font-weight:600;">View Appointment</a>
    </div>`;

  return baseLayout('Appointment Reminder - PT Clinic', body);
}

export function prescriptionReleasedEmail(
  patientName: string,
  doctorName: string
): string {
  const body = `
    <h2 style="margin:0 0 8px;color:#111827;font-size:20px;">Prescription Available</h2>
    <p style="margin:0 0 20px;color:#4b5563;font-size:15px;line-height:1.6;">
      Hello <strong>${patientName}</strong>, Dr. ${doctorName} has released your prescription. You can now view and download it from your PT Clinic account.
    </p>
    <div style="background-color:#f0fdfa;border:1px solid #99f6e4;border-radius:6px;padding:16px;margin:16px 0 24px;">
      <p style="margin:0;color:#0f766e;font-size:14px;line-height:1.5;">
        <strong>Tip:</strong> You can download your prescription as a PDF for your records or to share with your pharmacist.
      </p>
    </div>
    <div style="text-align:center;margin:24px 0 8px;">
      <a href="#" style="display:inline-block;background-color:#0d9488;color:#ffffff;text-decoration:none;padding:12px 32px;border-radius:6px;font-size:14px;font-weight:600;">View Prescription</a>
    </div>`;

  return baseLayout('Prescription Released - PT Clinic', body);
}

export function appointmentStatusUpdateEmail(
  patientName: string,
  doctorName: string,
  date: string,
  status: string
): string {
  const statusColors: Record<string, string> = {
    confirmed: '#16a34a',
    completed: '#2563eb',
    cancelled: '#dc2626',
    no_show: '#d97706',
    pending: '#6b7280',
  };
  const statusLabels: Record<string, string> = {
    confirmed: 'Confirmed',
    completed: 'Completed',
    cancelled: 'Cancelled',
    no_show: 'No Show',
    pending: 'Pending',
  };

  const color = statusColors[status] || '#6b7280';
  const label = statusLabels[status] || status;

  const body = `
    <h2 style="margin:0 0 8px;color:#111827;font-size:20px;">Appointment Status Updated</h2>
    <p style="margin:0 0 20px;color:#4b5563;font-size:15px;line-height:1.6;">
      Hello <strong>${patientName}</strong>, the status of your appointment has been updated.
    </p>
    ${detailsTable(
      infoRow('Doctor', `Dr. ${doctorName}`) +
      infoRow('Date', date) +
      infoRow('New Status', `<span style="color:${color};font-weight:600;">${label}</span>`)
    )}
    <p style="margin:0 0 12px;color:#4b5563;font-size:14px;line-height:1.5;">
      If you have any questions about this change, please contact the clinic.
    </p>
    <div style="text-align:center;margin:24px 0 8px;">
      <a href="#" style="display:inline-block;background-color:#0d9488;color:#ffffff;text-decoration:none;padding:12px 32px;border-radius:6px;font-size:14px;font-weight:600;">View Appointment</a>
    </div>`;

  return baseLayout('Appointment Updated - PT Clinic', body);
}
