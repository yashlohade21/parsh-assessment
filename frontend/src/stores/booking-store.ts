/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

import { create } from 'zustand'
import { Department, Doctor, TimeSlot } from '@/types'

interface BookingState {
  step: number;
  department: Department | null;
  doctor: Doctor | null;
  date: Date | null;
  timeSlot: TimeSlot | null;
  appointmentType: 'in_person' | 'telehealth';
  familyMemberId: string | null;
  bookedForName: string | null;
  bookedForRelation: string | null;
  appointmentId: string | null;
  appointmentFees: number;
  setStep: (step: number) => void;
  setDepartment: (dept: Department | null) => void;
  setDoctor: (doctor: Doctor | null) => void;
  setDate: (date: Date | null) => void;
  setTimeSlot: (slot: TimeSlot | null) => void;
  setAppointmentType: (type: 'in_person' | 'telehealth') => void;
  setFamilyMember: (id: string | null, name: string | null, relation: string | null) => void;
  setAppointmentResult: (id: string, fees: number) => void;
  prefill: (department: Department, doctor: Doctor) => void;
  reset: () => void;
}

export const useBookingStore = create<BookingState>((set) => ({
  step: 1,
  department: null,
  doctor: null,
  date: null,
  timeSlot: null,
  appointmentType: 'in_person',
  familyMemberId: null,
  bookedForName: null,
  bookedForRelation: null,
  appointmentId: null,
  appointmentFees: 0,
  setStep: (step) => set({ step }),
  setDepartment: (department) => set({ department, doctor: null, date: null, timeSlot: null }),
  setDoctor: (doctor) => set({ doctor, date: null, timeSlot: null }),
  setDate: (date) => set({ date, timeSlot: null }),
  setTimeSlot: (timeSlot) => set({ timeSlot }),
  setAppointmentType: (appointmentType) => set({ appointmentType }),
  setFamilyMember: (id, name, relation) => set({
    familyMemberId: id,
    bookedForName: name,
    bookedForRelation: relation,
  }),
  setAppointmentResult: (id, fees) => set({
    appointmentId: id,
    appointmentFees: fees,
  }),
  prefill: (department, doctor) => set({
    department,
    doctor,
    date: null,
    timeSlot: null,
    appointmentType: 'in_person',
    familyMemberId: null,
    bookedForName: null,
    bookedForRelation: null,
    step: 3,
  }),
  reset: () => set({
    step: 1,
    department: null,
    doctor: null,
    date: null,
    timeSlot: null,
    appointmentType: 'in_person',
    familyMemberId: null,
    bookedForName: null,
    bookedForRelation: null,
    appointmentId: null,
    appointmentFees: 0,
  }),
}))
