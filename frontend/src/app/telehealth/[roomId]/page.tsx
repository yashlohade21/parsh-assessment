/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

'use client'

import { useEffect, useState, useRef, useCallback } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useAuth } from '@/hooks/use-auth'
import api from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from 'sonner'
import {
  Video,
  VideoOff,
  Mic,
  MicOff,
  Phone,
  MessageSquare,
  FileText,
  Clock,
  Camera,
  AlertCircle,
  User,
} from 'lucide-react'

interface SessionInfo {
  id: string
  appointment_id: string
  room_id: string
  started_at: string | null
  ended_at: string | null
  session_notes: string | null
  appointments?: {
    id: string
    patient_id: string
    doctor_id: string
    appointment_date: string
    start_time: string
    end_time: string
    doctors?: {
      profiles?: { full_name: string; avatar_url: string | null }
    }
    patient_profiles?: { full_name: string; avatar_url: string | null }
  }
}

export default function TelehealthRoomPage() {
  const params = useParams()
  const router = useRouter()
  const { user, isLoading: authLoading } = useAuth()
  const roomId = params.roomId as string

  const [session, setSession] = useState<SessionInfo | null>(null)
  const [loading, setLoading] = useState(true)
  const [videoEnabled, setVideoEnabled] = useState(true)
  const [audioEnabled, setAudioEnabled] = useState(true)
  const [notes, setNotes] = useState('')
  const [savingNotes, setSavingNotes] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [callActive, setCallActive] = useState(false)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const [streamReady, setStreamReady] = useState(false)
  const [remoteJoined, setRemoteJoined] = useState(false)

  const localVideoRef = useRef<HTMLVideoElement>(null)
  const remoteVideoRef = useRef<HTMLVideoElement>(null)
  const localStreamRef = useRef<MediaStream | null>(null)

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login')
      return
    }
    if (user) {
      fetchSession()
    }
  }, [user, authLoading])

  // Timer for call duration
  useEffect(() => {
    let interval: NodeJS.Timeout
    if (callActive) {
      interval = setInterval(() => {
        setElapsed((prev) => prev + 1)
      }, 1000)
    }
    return () => clearInterval(interval)
  }, [callActive])

  // Simulate remote participant joining after a delay (demo mode)
  useEffect(() => {
    if (!callActive) return
    const timeout = setTimeout(() => {
      setRemoteJoined(true)
      // Mirror local stream to remote video element for demo
      if (remoteVideoRef.current && localStreamRef.current) {
        remoteVideoRef.current.srcObject = localStreamRef.current
      }
    }, 3000)
    return () => clearTimeout(timeout)
  }, [callActive])

  // Cleanup media tracks on unmount
  useEffect(() => {
    return () => {
      stopAllTracks()
    }
  }, [])

  const stopAllTracks = useCallback(() => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop())
      localStreamRef.current = null
    }
    setStreamReady(false)
  }, [])

  const initCamera = async () => {
    setCameraError(null)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
        audio: true,
      })
      localStreamRef.current = stream

      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream
      }
      setStreamReady(true)
      return true
    } catch (err: unknown) {
      const error = err as DOMException
      if (error.name === 'NotAllowedError') {
        setCameraError(
          'Camera permission was denied. Please allow camera access in your browser settings and try again.'
        )
      } else if (error.name === 'NotFoundError') {
        setCameraError('No camera found. Please connect a camera and try again.')
      } else if (error.name === 'NotReadableError') {
        setCameraError(
          'Camera is in use by another application. Please close other apps using the camera.'
        )
      } else {
        setCameraError(`Could not access camera: ${error.message}`)
      }
      return false
    }
  }

  const fetchSession = async () => {
    try {
      const { data } = await api.get(`/telehealth/${roomId}`)
      setSession(data.session)
      if (data.session?.session_notes) {
        setNotes(data.session.session_notes)
      }
    } catch {
      // Session may not exist yet -- that is OK for the demo
    } finally {
      setLoading(false)
    }
  }

  const startCall = async () => {
    const success = await initCamera()
    if (success) {
      setCallActive(true)
      setElapsed(0)
      setRemoteJoined(false)
      toast.success('Call started. Camera is active.')
    }
  }

  const endCall = () => {
    stopAllTracks()
    setCallActive(false)
    setRemoteJoined(false)
    toast.info('Call ended')
    router.push(user?.role === 'doctor' ? '/doctor/appointments' : '/patient/appointments')
  }

  const toggleVideo = () => {
    if (localStreamRef.current) {
      const videoTrack = localStreamRef.current.getVideoTracks()[0]
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled
        setVideoEnabled(videoTrack.enabled)
      }
    }
  }

  const toggleAudio = () => {
    if (localStreamRef.current) {
      const audioTrack = localStreamRef.current.getAudioTracks()[0]
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled
        setAudioEnabled(audioTrack.enabled)
      }
    }
  }

  const saveNotes = async () => {
    if (!session) return
    setSavingNotes(true)
    try {
      await api.patch(`/telehealth/${session.appointment_id}`, {
        session_notes: notes,
      })
      toast.success('Session notes saved')
    } catch {
      toast.error('Failed to save notes')
    } finally {
      setSavingNotes(false)
    }
  }

  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600)
    const m = Math.floor((seconds % 3600) / 60)
    const s = seconds % 60
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
  }

  // Derive participant info from session
  const remoteName = (() => {
    if (!session?.appointments) return user?.role === 'doctor' ? 'Patient' : 'Doctor'
    if (user?.role === 'doctor') {
      return session.appointments.patient_profiles?.full_name || 'Patient'
    }
    return session.appointments.doctors?.profiles?.full_name || 'Doctor'
  })()

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-gray-950 p-6">
        <Skeleton className="mx-auto h-[600px] max-w-5xl rounded-xl" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      {/* Video Area */}
      <div className="relative mx-auto max-w-6xl p-4">
        {/* Header bar */}
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Video className="h-5 w-5 text-teal-400" />
            <span className="text-sm text-gray-400">
              Room: {roomId.length > 16 ? `${roomId.slice(0, 16)}...` : roomId}
            </span>
            {callActive && streamReady && (
              <span className="flex items-center gap-1.5 rounded-full bg-green-600/20 px-2.5 py-0.5 text-xs text-green-400">
                <Camera className="h-3 w-3" />
                Camera Active
              </span>
            )}
          </div>
          {callActive && (
            <div className="flex items-center gap-2 rounded-full bg-red-600/20 px-3 py-1">
              <div className="h-2 w-2 animate-pulse rounded-full bg-red-500" />
              <Clock className="h-4 w-4 text-red-400" />
              <span className="font-mono text-sm text-red-400">
                {formatTime(elapsed)}
              </span>
            </div>
          )}
        </div>

        {/* Camera Error Alert */}
        {cameraError && (
          <div className="mb-4 flex items-start gap-3 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />
            <div>
              <p className="text-sm font-medium text-red-300">Camera Error</p>
              <p className="mt-0.5 text-sm text-red-400/80">{cameraError}</p>
              <Button
                size="sm"
                className="mt-2 bg-red-600 hover:bg-red-700"
                onClick={() => {
                  setCameraError(null)
                  startCall()
                }}
              >
                Try Again
              </Button>
            </div>
          </div>
        )}

        {/* Main Video Grid */}
        <div className="relative aspect-video overflow-hidden rounded-xl bg-gray-800">
          {callActive ? (
            <>
              {/* Remote Participant (main view) */}
              <div className="flex h-full items-center justify-center">
                {remoteJoined ? (
                  <div className="relative h-full w-full">
                    <video
                      ref={remoteVideoRef}
                      autoPlay
                      playsInline
                      muted
                      className="h-full w-full object-cover"
                      style={{ transform: 'scaleX(-1)' }}
                    />
                    <div className="absolute bottom-3 left-3 rounded-md bg-black/60 px-2.5 py-1">
                      <p className="text-sm font-medium text-white">{remoteName}</p>
                    </div>
                    {/* Connection quality indicator */}
                    <div className="absolute right-3 top-3 flex items-center gap-1 rounded-md bg-black/60 px-2 py-1">
                      <div className="flex gap-0.5">
                        <div className="h-2 w-1 rounded-sm bg-green-400" />
                        <div className="h-3 w-1 rounded-sm bg-green-400" />
                        <div className="h-4 w-1 rounded-sm bg-green-400" />
                        <div className="h-5 w-1 rounded-sm bg-green-400" />
                      </div>
                      <span className="ml-1 text-xs text-green-400">HD</span>
                    </div>
                  </div>
                ) : (
                  <div className="text-center">
                    <div className="mx-auto mb-4 flex h-24 w-24 items-center justify-center rounded-full bg-gray-700 ring-4 ring-gray-600">
                      <User className="h-12 w-12 text-gray-400" />
                    </div>
                    <p className="text-lg font-medium text-gray-300">{remoteName}</p>
                    <div className="mt-3 flex items-center justify-center gap-2">
                      <div
                        className="h-2 w-2 animate-bounce rounded-full bg-teal-400"
                        style={{ animationDelay: '0ms' }}
                      />
                      <div
                        className="h-2 w-2 animate-bounce rounded-full bg-teal-400"
                        style={{ animationDelay: '150ms' }}
                      />
                      <div
                        className="h-2 w-2 animate-bounce rounded-full bg-teal-400"
                        style={{ animationDelay: '300ms' }}
                      />
                    </div>
                    <p className="mt-2 text-sm text-gray-500">
                      Waiting for participant to join...
                    </p>
                  </div>
                )}
              </div>

              {/* Self view (picture-in-picture) */}
              <div className="absolute bottom-4 right-4 h-36 w-48 overflow-hidden rounded-lg border-2 border-teal-500/50 bg-gray-900 shadow-lg shadow-black/30">
                {videoEnabled ? (
                  <>
                    <video
                      ref={localVideoRef}
                      autoPlay
                      playsInline
                      muted
                      className="h-full w-full object-cover"
                      style={{ transform: 'scaleX(-1)' }}
                    />
                    <div className="absolute bottom-1.5 left-1.5 rounded bg-black/60 px-1.5 py-0.5">
                      <p className="text-xs text-gray-300">You</p>
                    </div>
                  </>
                ) : (
                  <div className="flex h-full flex-col items-center justify-center gap-2 bg-gray-800">
                    <VideoOff className="h-8 w-8 text-gray-500" />
                    <p className="text-xs text-gray-500">Camera off</p>
                  </div>
                )}
                {!audioEnabled && (
                  <div className="absolute right-1.5 top-1.5 rounded-full bg-red-600 p-1">
                    <MicOff className="h-3 w-3 text-white" />
                  </div>
                )}
              </div>
            </>
          ) : (
            /* Pre-call lobby */
            <div className="flex h-full flex-col items-center justify-center gap-6">
              <div className="relative">
                <div className="flex h-28 w-28 items-center justify-center rounded-full bg-gradient-to-br from-teal-500 to-teal-700 shadow-xl shadow-teal-500/20">
                  <Video className="h-14 w-14 text-white" />
                </div>
                <div className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full bg-gray-900 ring-4 ring-gray-800">
                  <Camera className="h-4 w-4 text-teal-400" />
                </div>
              </div>
              <div className="text-center">
                <p className="text-xl font-semibold text-gray-200">
                  Ready to start consultation
                </p>
                <p className="mt-1 text-sm text-gray-500">
                  Your camera and microphone will be activated
                </p>
              </div>
              <Button
                onClick={startCall}
                size="lg"
                className="bg-teal-600 px-8 hover:bg-teal-700"
              >
                <Video className="mr-2 h-5 w-5" />
                Start Call
              </Button>
            </div>
          )}
        </div>

        {/* Controls */}
        {callActive && (
          <div className="mt-4 flex items-center justify-center gap-3">
            <Button
              variant="outline"
              size="lg"
              className={`h-12 w-12 rounded-full border-gray-700 p-0 ${
                !audioEnabled
                  ? 'bg-red-600 text-white hover:bg-red-700 hover:text-white'
                  : 'bg-gray-800 text-white hover:bg-gray-700 hover:text-white'
              }`}
              onClick={toggleAudio}
              title={audioEnabled ? 'Mute microphone' : 'Unmute microphone'}
            >
              {audioEnabled ? (
                <Mic className="h-5 w-5" />
              ) : (
                <MicOff className="h-5 w-5" />
              )}
            </Button>
            <Button
              variant="outline"
              size="lg"
              className={`h-12 w-12 rounded-full border-gray-700 p-0 ${
                !videoEnabled
                  ? 'bg-red-600 text-white hover:bg-red-700 hover:text-white'
                  : 'bg-gray-800 text-white hover:bg-gray-700 hover:text-white'
              }`}
              onClick={toggleVideo}
              title={videoEnabled ? 'Turn off camera' : 'Turn on camera'}
            >
              {videoEnabled ? (
                <Video className="h-5 w-5" />
              ) : (
                <VideoOff className="h-5 w-5" />
              )}
            </Button>
            <Button
              size="lg"
              className="h-12 rounded-full bg-red-600 px-8 hover:bg-red-700"
              onClick={endCall}
              title="End call"
            >
              <Phone className="h-5 w-5 rotate-[135deg]" />
              <span className="ml-2">End</span>
            </Button>
          </div>
        )}

        {/* Doctor Notes Panel */}
        {user?.role === 'doctor' && (
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
            <Card className="border-gray-800 bg-gray-900">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm text-gray-300">
                  <MessageSquare className="h-4 w-4 text-teal-400" />
                  Session Notes
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Write session notes here..."
                  className="min-h-[120px] border-gray-700 bg-gray-800 text-gray-200 placeholder:text-gray-500"
                />
                <Button
                  onClick={saveNotes}
                  disabled={savingNotes}
                  className="mt-3 bg-teal-600 hover:bg-teal-700"
                  size="sm"
                >
                  {savingNotes ? 'Saving...' : 'Save Notes'}
                </Button>
              </CardContent>
            </Card>

            <Card className="border-gray-800 bg-gray-900">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm text-gray-300">
                  <FileText className="h-4 w-4 text-teal-400" />
                  Post-Call Actions
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button
                  variant="outline"
                  className="w-full justify-start border-gray-700 text-gray-300 hover:bg-gray-800"
                  onClick={() =>
                    router.push(
                      `/doctor/records/new?appointment=${session?.appointment_id}`
                    )
                  }
                >
                  <FileText className="mr-2 h-4 w-4" />
                  Write Medical Record
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start border-gray-700 text-gray-300 hover:bg-gray-800"
                  onClick={() =>
                    router.push(
                      `/doctor/prescriptions/new?appointment=${session?.appointment_id}`
                    )
                  }
                >
                  <MessageSquare className="mr-2 h-4 w-4" />
                  Write Prescription
                </Button>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  )
}
