import { create } from 'zustand'
import { Department, Doctor, TimeSlot } from '@/types'

interface BookingState {
  step: number;
  department: Department | null;
  doctor: Doctor | null;
  date: Date | null;
  timeSlot: TimeSlot | null;
  appointmentType: 'in_person' | 'telehealth';
  setStep: (step: number) => void;
  setDepartment: (dept: Department | null) => void;
  setDoctor: (doctor: Doctor | null) => void;
  setDate: (date: Date | null) => void;
  setTimeSlot: (slot: TimeSlot | null) => void;
  setAppointmentType: (type: 'in_person' | 'telehealth') => void;
  reset: () => void;
}

export const useBookingStore = create<BookingState>((set) => ({
  step: 1,
  department: null,
  doctor: null,
  date: null,
  timeSlot: null,
  appointmentType: 'in_person',
  setStep: (step) => set({ step }),
  setDepartment: (department) => set({ department, doctor: null, date: null, timeSlot: null }),
  setDoctor: (doctor) => set({ doctor, date: null, timeSlot: null }),
  setDate: (date) => set({ date, timeSlot: null }),
  setTimeSlot: (timeSlot) => set({ timeSlot }),
  setAppointmentType: (appointmentType) => set({ appointmentType }),
  reset: () => set({
    step: 1,
    department: null,
    doctor: null,
    date: null,
    timeSlot: null,
    appointmentType: 'in_person',
  }),
}))
