import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { FaStar } from 'react-icons/fa';
import { FALLBACK_PROPERTY_IMAGE, formatCurrency, getImageUrl } from '../utils/formatters';

function createPriceIcon(price, highlighted = false) {
  return L.divIcon({
    className: 'price-marker-pin',
    html: `<div style="background:${highlighted ? '#702D3C' : '#FFF9F2'};color:${
      highlighted ? '#FFF9F2' : '#49343A'
    };border:1px solid rgba(0,0,0,0.16);border-radius:9999px;padding:4px 10px;font-weight:700;font-size:12px;box-shadow:0 3px 10px rgba(0,0,0,0.18);white-space:nowrap;display:inline-block;">${formatCurrency(
      price
    )}</div>`,
    iconSize: [64, 28],
    iconAnchor: [32, 14],
  });
}

function createPinIcon() {
  return L.divIcon({
    className: 'price-marker-pin',
    html: `<div style="width:28px;height:28px;background:#702D3C;border:3px solid #FFF9F2;border-radius:9999px;box-shadow:0 4px 12px rgba(73,52,58,0.28);"></div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

function FitMapBounds({ properties }) {
  const map = useMap();
  useEffect(() => {
    const valid = properties.filter(
      (p) =>
        typeof p.location?.coordinates?.lat === 'number' &&
        typeof p.location?.coordinates?.lng === 'number'
    );
    if (valid.length === 1) {
      map.setView([valid[0].location.coordinates.lat, valid[0].location.coordinates.lng], 12);
    } else if (valid.length > 1) {
      const bounds = L.latLngBounds(
        valid.map((p) => [p.location.coordinates.lat, p.location.coordinates.lng])
      );
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 12 });
    }
  }, [properties, map]);
  return null;
}

function MapSizeSync({ singlePin, propertiesCount }) {
  const map = useMap();
  useEffect(() => {
    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 120);
    return () => clearTimeout(timer);
  }, [map, singlePin?.lat, singlePin?.lng, propertiesCount]);
  return null;
}

function CoordinatePicker({ onSelect }) {
  useMapEvents({
    click(e) {
      if (onSelect) {
        onSelect({
          lat: Number(e.latlng.lat.toFixed(5)),
          lng: Number(e.latlng.lng.toFixed(5)),
        });
      }
    },
  });
  return null;
}

export default function PropertyMap({
  properties = [],
  singlePin = null,
  heightClass = 'h-[420px]',
  onSelectCoordinates = null,
}) {
  const validProperties = properties.filter(
    (p) =>
      typeof p.location?.coordinates?.lat === 'number' &&
      typeof p.location?.coordinates?.lng === 'number'
  );

  const initialCenter = singlePin
    ? [singlePin.lat, singlePin.lng]
    : validProperties.length > 0
    ? [validProperties[0].location.coordinates.lat, validProperties[0].location.coordinates.lng]
    : [34.0356, -118.6894];

  return (
    <div className={`w-full ${heightClass} rounded-2xl overflow-hidden border border-neutral-200 relative`}>
      <MapContainer
        center={initialCenter}
        zoom={singlePin ? 11 : 3}
        scrollWheelZoom={false}
        className="w-full h-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapSizeSync singlePin={singlePin} propertiesCount={validProperties.length} />

        {onSelectCoordinates && <CoordinatePicker onSelect={onSelectCoordinates} />}

        {singlePin && (
          <Marker position={[singlePin.lat, singlePin.lng]} icon={createPinIcon()}>
            {singlePin.label && (
              <Popup>
                <div className="text-xs font-semibold text-neutral-900">{singlePin.label}</div>
              </Popup>
            )}
          </Marker>
        )}

        {!singlePin && validProperties.length > 0 && <FitMapBounds properties={validProperties} />}

        {!singlePin &&
          validProperties.map((prop) => (
            <Marker
              key={prop._id}
              position={[prop.location.coordinates.lat, prop.location.coordinates.lng]}
              icon={createPriceIcon(prop.pricePerNight)}
            >
              <Popup minWidth={210} maxWidth={240}>
                <Link to={`/properties/${prop._id}`} className="block group">
                  <img
                    src={getImageUrl(prop.images?.[0]?.url)}
                    alt={prop.title}
                    onError={(e) => {
                      e.currentTarget.src = FALLBACK_PROPERTY_IMAGE;
                    }}
                    className="w-full h-28 object-cover rounded-lg mb-2"
                  />
                  <div className="flex items-center justify-between gap-1">
                    <p className="font-semibold text-xs text-neutral-900 truncate">
                      {prop.location.city}, {prop.location.country}
                    </p>
                    <span className="flex items-center gap-0.5 text-[11px] font-semibold text-neutral-800">
                      <FaStar className="w-3 h-3 text-neutral-900" />
                      {prop.reviewCount > 0 ? prop.ratingAverage.toFixed(1) : 'New'}
                    </span>
                  </div>
                  <p className="text-xs text-neutral-600 truncate mt-0.5">{prop.title}</p>
                  <p className="text-xs font-bold text-neutral-900 mt-1">
                    {formatCurrency(prop.pricePerNight)} <span className="font-normal">night</span>
                  </p>
                </Link>
              </Popup>
            </Marker>
          ))}
      </MapContainer>
    </div>
  );
}
