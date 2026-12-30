import { useEffect, useRef, useState } from 'react'
import { divIcon, type Map as LeafletMap } from 'leaflet'
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import { Button } from '../../components/ui/button'

type Coordinates = [longitude: number, latitude: number]
const pinIcon = divIcon({
  className: 'rounded-full border-2 border-white bg-orange-600 shadow-lg',
  iconSize: [20, 20],
  iconAnchor: [10, 10],
})

function PickOnClick({ onChange }: { onChange: (coordinates: Coordinates) => void }) {
  useMapEvents({
    click(event) {
      onChange([event.latlng.lng, event.latlng.lat])
    },
  })
  return null
}

function ShowSelectedLocation({
  coordinates,
  onChange,
}: {
  coordinates: Coordinates | null
  onChange: (coordinates: Coordinates) => void
}) {
  const map = useMap()
  useEffect(() => {
    if (coordinates) map.setView([coordinates[1], coordinates[0]], Math.max(map.getZoom(), 18))
  }, [coordinates, map])
  return coordinates ? (
    <Marker
      position={[coordinates[1], coordinates[0]]}
      icon={pinIcon}
      draggable
      eventHandlers={{
        dragend(event) {
          const point = event.target.getLatLng()
          onChange([point.lng, point.lat])
        },
      }}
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
  const [accuracy, setAccuracy] = useState<number | null>(null)

  function selectLocation(position: Coordinates) {
    setAccuracy(null)
    onChange(position)
  }

  function useCurrentLocation() {
    setError('')
    setAccuracy(null)
    if (!navigator.geolocation) {
      setError('This browser cannot access your location. Place the pin on the map instead.')
      return
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setAccuracy(Number.isFinite(coords.accuracy) ? Math.round(coords.accuracy) : null)
        onChange([coords.longitude, coords.latitude])
      },
      () => setError('Location access was unavailable. Place the pin on the map instead.'),
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 0 },
    )
  }

  function pinMapCenter() {
    const center = map.current?.getCenter()
    if (center) selectLocation([center.lng, center.lat])
  }

  return (
    <div>
      <p className="mb-2 text-sm font-medium">Venue location</p>
      <p className="mb-3 text-sm text-stone-600">
        Click the map to place a pin, then zoom in and drag it to the venue entrance. You can also
        use your current location when you are at the venue.
      </p>
      <MapContainer
        ref={map}
        center={coordinates ? [coordinates[1], coordinates[0]] : [20.5937, 78.9629]}
        zoom={coordinates ? 18 : 5}
        scrollWheelZoom={false}
        className="h-72 w-full rounded-lg border border-stone-300"
      >
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <PickOnClick onChange={selectLocation} />
        <ShowSelectedLocation coordinates={coordinates} onChange={selectLocation} />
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
          Venue pin selected. Drag it to the exact entrance before saving.
        </p>
      )}
      {accuracy !== null && (
        <p className="mt-2 text-sm text-stone-600">
          Your device estimates this location within about {accuracy} metres. Check the pin on the
          map before saving.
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
