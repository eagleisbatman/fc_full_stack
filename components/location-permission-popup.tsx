'use client'

import { useState, useEffect } from 'react'
import { MapPin, X } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'

interface LocationPermissionProps {
  open: boolean
  onClose: () => void
  onLocationDetected: (location: {
    name: string
    latitude: number
    longitude: number
  }) => void
}

export function LocationPermissionPopup({
  open,
  onClose,
  onLocationDetected,
}: LocationPermissionProps) {
  const [isLoading, setIsLoading] = useState(false)

  const requestLocation = async () => {
    setIsLoading(true)

    try {
      // Request geolocation permission
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0,
        })
      })

      const { latitude, longitude } = position.coords

      // Send to API for reverse geocoding and saving
      const response = await fetch('/api/location', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ latitude, longitude }),
      })

      const data = await response.json()

      if (!response.ok) {
        console.error('Location save error:', data)
        throw new Error(data.error || 'Failed to save location')
      }

      toast.success(`Location detected: ${data.location.name}`)
      onLocationDetected(data.location)
      onClose()
    } catch (error: any) {
      console.error('Location error:', error)

      if (error.code === 1) {
        toast.error('Location permission denied. Please enable location access in your browser settings.')
      } else if (error.code === 2) {
        toast.error('Unable to determine your location. Please try again.')
      } else if (error.code === 3) {
        toast.error('Location request timed out. Please try again.')
      } else {
        toast.error('Failed to detect location. Please try again.')
      }
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MapPin className="h-5 w-5" />
            Enable Location Services
          </DialogTitle>
          <DialogDescription className="pt-2">
            FarmerChat needs your location to provide accurate weather information and
            location-specific agricultural advice.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/20 p-4">
            <h4 className="font-medium text-sm mb-2">We use your location to:</h4>
            <ul className="text-sm text-muted-foreground space-y-1">
              <li>• Provide real-time weather updates</li>
              <li>• Give region-specific crop advice</li>
              <li>• Alert you about local pest outbreaks</li>
              <li>• Suggest suitable crops for your area</li>
            </ul>
          </div>

          <p className="text-xs text-muted-foreground">
            Your location data is securely stored and never shared with third parties.
          </p>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            variant="outline"
            onClick={onClose}
            disabled={isLoading}
          >
            Not Now
          </Button>
          <Button
            onClick={requestLocation}
            disabled={isLoading}
            className="bg-emerald-600 hover:bg-emerald-700"
          >
            {isLoading ? (
              <>
                <span className="animate-pulse">Detecting location...</span>
              </>
            ) : (
              <>
                <MapPin className="mr-2 h-4 w-4" />
                Allow Location Access
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}