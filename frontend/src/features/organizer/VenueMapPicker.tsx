import { useEffect, useRef, useState } from 'react'
import type { Map as LeafletMap } from 'leaflet'
import { CircleMarker, MapContainer, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import { Button } from '../../components/ui/button'

type Coordinates = [longitude: number, latitude: number]

function PickOnClick({ onChange }: { onChange: (coordinates: Coordinates) => void }) {
  useMapEvents({
    click(event) {
      onChange([event.latlng.lng, event.latlng.lat])
    },
  })
  return null
}

function ShowSelectedLocation({ coordinates }: { coordinates: Coordinates | null }) {
  const map = useMap()
  useEffect(() => {
    if (coordinates) map.setView([coordinates[1], coordinates[0]], Math.max(map.getZoom(), 14))
  }, [coordinates, map])
  return coordinates ? (
    <CircleMarker
      center={[coordinates[1], coordinates[0]]}
      radius={9}
      pathOptions={{ color: '#a84a00', fillColor: '#f97316', fillOpacity: 0.9 }}
    />
  ) : null
}

export function VenueMapPicker({
  coordinates,
  onChange,
}: {
  coordinates: Coordinates | null
  onChange: (coordinates: Coordinates) => void
}) {
  const map = useRef<LeafletMap | null>(null)
  const [error, setError] = useState('')

  function useCurrentLocation() {
    setError('')
    if (!navigator.geolocation) {
      setError('This browser cannot access your location. Place the pin on the map instead.')
      return
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => onChange([coords.longitude, coords.latitude]),
      () => setError('Location access was unavailable. Place the pin on the map instead.'),
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 300_000 },
    )
  }

  function pinMapCenter() {
    const center = map.current?.getCenter()
    if (center) onChange([center.lng, center.lat])
  }

  return (
    <div>
      <p className="mb-2 text-sm font-medium">Venue location</p>
      <p className="mb-3 text-sm text-stone-600">
        Move the map to your venue and place a pin. You can also use your current location when you
        are at the venue.
      </p>
      <MapContainer
        ref={map}
        center={coordinates ? [coordinates[1], coordinates[0]] : [20.5937, 78.9629]}
        zoom={coordinates ? 14 : 5}
        scrollWheelZoom={false}
        className="h-72 w-full rounded-lg border border-stone-300"
      >
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <PickOnClick onChange={onChange} />
        <ShowSelectedLocation coordinates={coordinates} />
      </MapContainer>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button type="button" variant="outline" onClick={useCurrentLocation}>
          Use my current location
        </Button>
        <Button type="button" variant="outline" onClick={pinMapCenter}>
          Place pin at map center
        </Button>
      </div>
      {coordinates && (
        <p role="status" className="mt-2 text-sm text-green-800">
          Venue pin selected. Move it if needed before saving.
        </p>
      )}
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  )
}
