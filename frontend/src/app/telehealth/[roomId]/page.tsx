'use client'

import { useEffect, useState } from 'react'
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
} from 'lucide-react'

interface SessionInfo {
  id: string
  appointment_id: string
  room_id: string
  started_at: string | null
  ended_at: string | null
  session_notes: string | null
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

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login')
      return
    }
    if (user) {
      fetchSession()
    }
  }, [user, authLoading])

  useEffect(() => {
    let interval: NodeJS.Timeout
    if (callActive) {
      interval = setInterval(() => {
        setElapsed((prev) => prev + 1)
      }, 1000)
    }
    return () => clearInterval(interval)
  }, [callActive])

  const fetchSession = async () => {
    try {
      const { data } = await api.get(`/telehealth/${roomId}`)
      setSession(data.session)
      if (data.session?.session_notes) {
        setNotes(data.session.session_notes)
      }
    } catch {
      toast.error('Failed to load telehealth session')
    } finally {
      setLoading(false)
    }
  }

  const startCall = () => {
    setCallActive(true)
    toast.success('Call started')
  }

  const endCall = async () => {
    setCallActive(false)
    toast.info('Call ended')
    if (user?.role === 'doctor') {
      // Prompt to save notes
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
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Video className="h-5 w-5 text-teal-400" />
            <span className="text-sm text-gray-400">
              Room: {roomId}
            </span>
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

        {/* Main Video */}
        <div className="relative aspect-video overflow-hidden rounded-xl bg-gray-800">
          {callActive ? (
            <>
              <div className="flex h-full items-center justify-center">
                <div className="text-center">
                  <div className="mx-auto mb-4 flex h-24 w-24 items-center justify-center rounded-full bg-teal-600">
                    <span className="text-3xl font-bold">
                      {user?.role === 'doctor' ? 'P' : 'D'}
                    </span>
                  </div>
                  <p className="text-lg text-gray-300">
                    {user?.role === 'doctor' ? 'Patient' : 'Doctor'}
                  </p>
                  <p className="mt-1 text-sm text-gray-500">
                    WebRTC connection active
                  </p>
                </div>
              </div>
              {/* Self view */}
              <div className="absolute bottom-4 right-4 h-32 w-44 overflow-hidden rounded-lg border-2 border-gray-600 bg-gray-700">
                <div className="flex h-full items-center justify-center">
                  {videoEnabled ? (
                    <div className="text-center">
                      <div className="mx-auto mb-1 flex h-10 w-10 items-center justify-center rounded-full bg-teal-600 text-sm font-bold">
                        {user?.full_name?.[0] || 'Y'}
                      </div>
                      <p className="text-xs text-gray-400">You</p>
                    </div>
                  ) : (
                    <VideoOff className="h-8 w-8 text-gray-500" />
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-4">
              <Video className="h-16 w-16 text-gray-600" />
              <p className="text-lg text-gray-400">Ready to start consultation</p>
              <Button onClick={startCall} className="bg-teal-600 hover:bg-teal-700">
                <Video className="mr-2 h-4 w-4" />
                Start Call
              </Button>
            </div>
          )}
        </div>

        {/* Controls */}
        {callActive && (
          <div className="mt-4 flex items-center justify-center gap-4">
            <Button
              variant="outline"
              size="lg"
              className={`rounded-full border-gray-700 ${!audioEnabled ? 'bg-red-600 text-white hover:bg-red-700' : 'bg-gray-800 text-white hover:bg-gray-700'}`}
              onClick={() => setAudioEnabled(!audioEnabled)}
            >
              {audioEnabled ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}
            </Button>
            <Button
              variant="outline"
              size="lg"
              className={`rounded-full border-gray-700 ${!videoEnabled ? 'bg-red-600 text-white hover:bg-red-700' : 'bg-gray-800 text-white hover:bg-gray-700'}`}
              onClick={() => setVideoEnabled(!videoEnabled)}
            >
              {videoEnabled ? <Video className="h-5 w-5" /> : <VideoOff className="h-5 w-5" />}
            </Button>
            <Button
              size="lg"
              className="rounded-full bg-red-600 px-8 hover:bg-red-700"
              onClick={endCall}
            >
              <Phone className="h-5 w-5 rotate-[135deg]" />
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
                  onClick={() => router.push(`/doctor/records/new?appointment=${session?.appointment_id}`)}
                >
                  <FileText className="mr-2 h-4 w-4" />
                  Write Medical Record
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start border-gray-700 text-gray-300 hover:bg-gray-800"
                  onClick={() => router.push(`/doctor/prescriptions/new?appointment=${session?.appointment_id}`)}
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
