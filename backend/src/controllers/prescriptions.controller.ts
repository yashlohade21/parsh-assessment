/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

import { Response, NextFunction } from 'express';
import { z } from 'zod';
import PDFDocument from 'pdfkit';
import { supabase } from '../lib/supabase';
import type { AuthRequest } from '../types';
import { sendEmail } from '../lib/email';
import { prescriptionReleasedEmail } from '../lib/email-templates';

const medicationSchema = z.object({
  name: z.string().min(1),
  dosage: z.string().min(1),
  frequency: z.string().min(1),
  duration: z.string().min(1),
  notes: z.string().optional(),
});

const createPrescriptionSchema = z.object({
  patient_id: z.string().uuid(),
  appointment_id: z.string().uuid(),
  medications: z.array(medicationSchema).min(1, 'At least one medication is required'),
  notes: z.string().optional(),
});

export async function listPrescriptions(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const user = req.user!;
    const { page = '1', limit = '20' } = req.query;
    const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit as string, 10) || 20));
    const offset = (pageNum - 1) * limitNum;

    let query = supabase
      .from('prescriptions')
      .select(`
        *,
        doctors:doctor_id (
          id, specialization,
          profiles:user_id ( full_name )
        ),
        patient_profiles:patient_id ( full_name )
      `, { count: 'exact' })
      .range(offset, offset + limitNum - 1)
      .order('created_at', { ascending: false });

    if (user.role === 'patient') {
      query = query.eq('patient_id', user.id).eq('is_released', true);
    } else if (user.role === 'doctor') {
      const { data: doctorRec } = await supabase
        .from('doctors')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (doctorRec) {
        query = query.eq('doctor_id', doctorRec.id);
      }
    }
    // admin sees all

    const { data, error, count } = await query;

    if (error) {
      next({ status: 500, message: error.message });
      return;
    }

    res.json({
      prescriptions: data || [],
      pagination: {
        page: pageNum,
        limit: limitNum,
        total: count || 0,
        total_pages: Math.ceil((count || 0) / limitNum),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function createPrescription(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const user = req.user!;
    const body = createPrescriptionSchema.parse(req.body);

    // Get doctor record
    const { data: doctorRec } = await supabase
      .from('doctors')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (!doctorRec) {
      next({ status: 403, message: 'Doctor profile not found' });
      return;
    }

    const { data: prescription, error } = await supabase
      .from('prescriptions')
      .insert({
        patient_id: body.patient_id,
        doctor_id: doctorRec.id,
        appointment_id: body.appointment_id,
        medications: body.medications,
        notes: body.notes || null,
        is_released: false,
      })
      .select()
      .single();

    if (error) {
      next({ status: 500, message: error.message });
      return;
    }

    res.status(201).json({ prescription });
  } catch (err) {
    next(err);
  }
}

export async function releasePrescription(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const user = req.user!;
    const { id } = req.params;

    // Verify the prescription belongs to this doctor
    const { data: doctorRec } = await supabase
      .from('doctors')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (!doctorRec) {
      next({ status: 403, message: 'Doctor profile not found' });
      return;
    }

    const { data: existing } = await supabase
      .from('prescriptions')
      .select('*')
      .eq('id', id)
      .single();

    if (!existing) {
      next({ status: 404, message: 'Prescription not found' });
      return;
    }

    // Admin or the prescribing doctor can release
    if (user.role !== 'admin' && existing.doctor_id !== doctorRec.id) {
      next({ status: 403, message: 'Only the prescribing doctor can release this prescription' });
      return;
    }

    const { data: prescription, error } = await supabase
      .from('prescriptions')
      .update({
        is_released: true,
        released_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      next({ status: 500, message: error.message });
      return;
    }

    // Notify patient
    await supabase.from('notifications').insert({
      user_id: existing.patient_id,
      title: 'Prescription Released',
      message: 'Your prescription has been released and is now available to view.',
      type: 'prescription',
      link: `/prescriptions/${id}`,
    });

    // Send prescription released email (fire-and-forget)
    const { data: { user: rxAuthUser } } = await supabase.auth.admin.getUserById(existing.patient_id);
    if (rxAuthUser?.email) {
      const { data: rxPatientProfile } = await supabase.from('profiles').select('full_name').eq('id', existing.patient_id).single();
      const { data: rxDoctorProfile } = await supabase.from('profiles').select('full_name').eq('id', user.id).single();
      sendEmail(
        rxAuthUser.email,
        'Prescription Released - PT Clinic',
        prescriptionReleasedEmail(
          rxPatientProfile?.full_name || 'Patient',
          rxDoctorProfile?.full_name || 'Doctor'
        )
      );
    }

    res.json({ prescription });
  } catch (err) {
    next(err);
  }
}

export async function downloadPrescriptionPDF(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const user = req.user!;
    const { id } = req.params;

    // Fetch prescription with doctor and patient details
    const { data: prescription, error } = await supabase
      .from('prescriptions')
      .select(`
        *,
        doctors:doctor_id (
          id, specialization, department_id,
          profiles:user_id ( full_name ),
          departments:department_id ( name )
        ),
        patient_profiles:patient_id ( full_name )
      `)
      .eq('id', id)
      .single();

    if (error || !prescription) {
      next({ status: 404, message: 'Prescription not found' });
      return;
    }

    // Authorization: patients can only download their own released prescriptions
    if (user.role === 'patient') {
      if (prescription.patient_id !== user.id || !prescription.is_released) {
        next({ status: 403, message: 'You do not have access to this prescription' });
        return;
      }
    } else if (user.role === 'doctor') {
      const { data: doctorRec } = await supabase
        .from('doctors')
        .select('id')
        .eq('user_id', user.id)
        .single();
      if (!doctorRec || prescription.doctor_id !== doctorRec.id) {
        next({ status: 403, message: 'You do not have access to this prescription' });
        return;
      }
    }
    // admin can download any

    const doctorProfile = prescription.doctors?.profiles as any;
    const doctorName = doctorProfile?.full_name || 'Doctor';
    const specialization = prescription.doctors?.specialization || '';
    const department = (prescription.doctors?.departments as any)?.name || '';
    const patientName = (prescription.patient_profiles as any)?.full_name || 'Patient';
    const medications: any[] = prescription.medications || [];
    const notes: string = prescription.notes || '';
    const prescriptionDate = new Date(prescription.created_at).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });

    // Generate PDF
    const doc = new PDFDocument({ size: 'A4', margin: 50 });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="prescription-${id.slice(0, 8)}.pdf"`
    );

    doc.pipe(res);

    // --- Clinic Header ---
    doc
      .fontSize(20)
      .font('Helvetica-Bold')
      .fillColor('#0d9488')
      .text('PT Clinic', { align: 'center' });

    doc
      .fontSize(11)
      .font('Helvetica')
      .fillColor('#555555')
      .text('Multi-Specialty Physiotherapy', { align: 'center' });

    doc.moveDown(0.3);
    doc
      .strokeColor('#0d9488')
      .lineWidth(1.5)
      .moveTo(50, doc.y)
      .lineTo(doc.page.width - 50, doc.y)
      .stroke();

    doc.moveDown(1);

    // --- Date ---
    doc
      .fontSize(10)
      .fillColor('#333333')
      .font('Helvetica')
      .text(`Date: ${prescriptionDate}`, { align: 'right' });

    doc.moveDown(1);

    // --- Patient Info ---
    doc
      .fontSize(12)
      .font('Helvetica-Bold')
      .fillColor('#111111')
      .text('Patient Name: ', { continued: true })
      .font('Helvetica')
      .text(patientName);

    doc.moveDown(0.8);

    // --- Doctor Info ---
    doc
      .font('Helvetica-Bold')
      .text('Prescribing Doctor: ', { continued: true })
      .font('Helvetica')
      .text(`Dr. ${doctorName}`);

    if (specialization) {
      doc.fontSize(10).fillColor('#555555').text(`Specialization: ${specialization}`);
    }
    if (department) {
      doc.fontSize(10).fillColor('#555555').text(`Department: ${department}`);
    }

    doc.moveDown(1.2);

    // --- Medications Table ---
    doc
      .fontSize(14)
      .font('Helvetica-Bold')
      .fillColor('#0d9488')
      .text('Medications');

    doc.moveDown(0.5);

    const tableTop = doc.y;
    const colX = [50, 180, 290, 390];
    const colWidths = [130, 110, 100, 115];
    const headers = ['Medication', 'Dosage', 'Frequency', 'Duration'];

    // Table header background
    doc
      .rect(50, tableTop, doc.page.width - 100, 22)
      .fill('#f0fdfa');

    doc.fontSize(10).font('Helvetica-Bold').fillColor('#0d9488');
    headers.forEach((header, i) => {
      doc.text(header, colX[i], tableTop + 6, { width: colWidths[i] });
    });

    let rowY = tableTop + 28;

    doc.font('Helvetica').fillColor('#333333');
    medications.forEach((med, idx) => {
      // Check for page break
      if (rowY > doc.page.height - 120) {
        doc.addPage();
        rowY = 50;
      }

      // Alternating row background
      if (idx % 2 === 0) {
        doc.rect(50, rowY - 4, doc.page.width - 100, 22).fill('#fafafa');
      }

      doc.fillColor('#333333').fontSize(9);
      doc.text(med.name || '', colX[0], rowY, { width: colWidths[0] });
      doc.text(med.dosage || '', colX[1], rowY, { width: colWidths[1] });
      doc.text(med.frequency || '', colX[2], rowY, { width: colWidths[2] });
      doc.text(med.duration || '', colX[3], rowY, { width: colWidths[3] });

      rowY += 24;
    });

    if (medications.length === 0) {
      doc.fontSize(10).fillColor('#999999').text('No medications listed.', colX[0], rowY);
      rowY += 24;
    }

    // --- Notes Section ---
    if (notes) {
      doc.y = rowY + 16;
      doc
        .fontSize(12)
        .font('Helvetica-Bold')
        .fillColor('#0d9488')
        .text('Notes');

      doc.moveDown(0.3);
      doc
        .fontSize(10)
        .font('Helvetica')
        .fillColor('#333333')
        .text(notes, { width: doc.page.width - 100 });
    }

    // --- Footer ---
    const footerY = doc.page.height - 60;
    doc
      .fontSize(8)
      .font('Helvetica-Oblique')
      .fillColor('#999999')
      .text('This is a computer-generated prescription.', 50, footerY, {
        align: 'center',
        width: doc.page.width - 100,
      });

    doc.end();
  } catch (err) {
    next(err);
  }
}
