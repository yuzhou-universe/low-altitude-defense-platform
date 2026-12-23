<script setup lang="ts">
import L from 'leaflet'
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type {
  CurrentPosition,
  DeviceRecord,
  DroneRecord,
  LatLngPoint,
  PlatformEvent,
  WarningZone,
} from '@/types'

const props = withDefaults(
  defineProps<{
    drones?: DroneRecord[]
    devices?: DeviceRecord[]
    zones?: WarningZone[]
    events?: PlatformEvent[]
    currentPosition?: CurrentPosition | null
    draftPoints?: LatLngPoint[]
    drawing?: boolean
    center?: [number, number]
    zoom?: number
    showTracks?: boolean
  }>(),
  {
    drones: () => [],
    devices: () => [],
    zones: () => [],
    events: () => [],
    currentPosition: null,
    draftPoints: () => [],
    drawing: false,
    center: () => [31.2304, 121.4737],
    zoom: 13,
    showTracks: true,
  },
)

const emit = defineEmits<{
  mapClick: [point: LatLngPoint]
  featureClick: [payload: { kind: 'drone' | 'device' | 'event'; id: string }]
}>()

const mapElement = ref<HTMLDivElement | null>(null)
let map: L.Map | null = null
let resizeObserver: ResizeObserver | null = null
const layers: Record<string, L.LayerGroup> = {}

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;',
    }
    return entities[character]
  })

const markerIcon = (className: string) =>
  L.divIcon({
    className: 'defense-marker-wrap',
    html: `<span class="defense-marker ${className}"><i></i></span>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  })

const tooltipOptions: L.TooltipOptions = {
  direction: 'top',
  offset: [0, -11],
  opacity: 1,
  className: 'defense-tooltip',
}

const clearLayer = (name: string) => {
  layers[name]?.clearLayers()
}

const renderZones = () => {
  if (!map) return
  clearLayer('zones')
  props.zones.forEach((zone) => {
    if (zone.points.length < 3) return
    const polygon = L.polygon(
      zone.points.map((point) => [point.lat, point.lng]),
      {
        color: zone.color,
        weight: 2,
        opacity: 0.9,
        fillColor: zone.color,
        fillOpacity: 0.13,
      },
    ).addTo(layers.zones)
    polygon.bindTooltip(escapeHtml(zone.name), tooltipOptions)
  })
}

const renderDrones = () => {
  if (!map) return
  clearLayer('drones')
  props.drones.forEach((drone) => {
    if (props.showTracks && drone.track.length > 1) {
      const color =
        drone.category === 'blacklist'
          ? '#ff6464'
          : drone.category === 'whitelist'
            ? '#58a6ff'
            : '#2dd4bf'
      L.polyline(
        drone.track.map((point) => [point.lat, point.lng]),
        {
          color,
          weight: 2,
          opacity: 0.68,
          dashArray: drone.category === 'blacklist' ? undefined : '5 5',
        },
      ).addTo(layers.drones)
    }

    const marker = L.marker([drone.lat, drone.lng], {
      icon: markerIcon(`marker-drone marker-${drone.category}`),
      zIndexOffset: drone.category === 'blacklist' ? 500 : 200,
    }).addTo(layers.drones)
    marker.bindTooltip(escapeHtml(`${drone.name} · ${drone.altitude}m`), tooltipOptions)
    marker.on('click', () => emit('featureClick', { kind: 'drone', id: drone.id }))
  })
}

const renderDevices = () => {
  if (!map) return
  clearLayer('devices')
  props.devices.forEach((device) => {
    const marker = L.marker([device.lat, device.lng], {
      icon: markerIcon(`marker-device marker-device-${device.type}`),
    }).addTo(layers.devices)
    marker.bindTooltip(escapeHtml(device.name), tooltipOptions)
    marker.on('click', () => emit('featureClick', { kind: 'device', id: device.id }))
  })
}

const renderEvents = () => {
  if (!map) return
  clearLayer('events')
  props.events
    .filter((event) => !event.resolved)
    .forEach((event) => {
      const marker = L.marker([event.lat, event.lng], {
        icon: markerIcon(`marker-event marker-event-${event.level}`),
        zIndexOffset: 600,
      }).addTo(layers.events)
      marker.bindTooltip(escapeHtml(event.title), tooltipOptions)
      marker.on('click', () => emit('featureClick', { kind: 'event', id: event.id }))
    })
}

const renderPosition = () => {
  if (!map) return
  clearLayer('position')
  const position = props.currentPosition
  if (!position) return

  L.circle([position.lat, position.lng], {
    radius: Math.max(position.accuracy, 30),
    color: '#58a6ff',
    weight: 1,
    opacity: 0.45,
    fillColor: '#58a6ff',
    fillOpacity: 0.06,
  }).addTo(layers.position)

  const marker = L.marker([position.lat, position.lng], {
    icon: markerIcon('marker-position'),
    zIndexOffset: 1000,
  }).addTo(layers.position)
  marker.bindTooltip('我的真实位置', tooltipOptions)
}

const renderDraft = () => {
  if (!map) return
  clearLayer('draft')
  if (props.draftPoints.length > 1) {
    L.polyline(
      props.draftPoints.map((point) => [point.lat, point.lng]),
      {
        color: '#ffd166',
        weight: 2,
        dashArray: '7 5',
      },
    ).addTo(layers.draft)
  }
  if (props.drawing && props.draftPoints.length >= 3) {
    L.polygon(
      props.draftPoints.map((point) => [point.lat, point.lng]),
      {
        color: '#ffd166',
        weight: 1,
        fillColor: '#ffd166',
        fillOpacity: 0.08,
      },
    ).addTo(layers.draft)
  }
  props.draftPoints.forEach((point, index) => {
    L.circleMarker([point.lat, point.lng], {
      radius: 4,
      color: '#ffd166',
      weight: 2,
      fillColor: '#071b28',
      fillOpacity: 1,
    })
      .bindTooltip(`顶点 ${index + 1}`, tooltipOptions)
      .addTo(layers.draft)
  })
}

const renderAll = () => {
  renderZones()
  renderDrones()
  renderDevices()
  renderEvents()
  renderPosition()
  renderDraft()
}

const flyTo = (point: LatLngPoint, zoom?: number) => {
  if (!map) return
  map.flyTo([point.lat, point.lng], zoom ?? Math.max(map.getZoom(), 15), {
    duration: 0.7,
  })
}

const resetView = () => {
  map?.flyTo(props.center, props.zoom, { duration: 0.6 })
}

const fitAll = () => {
  if (!map) return
  const points: L.LatLngExpression[] = [
    ...props.drones.map((item) => [item.lat, item.lng] as [number, number]),
    ...props.devices.map((item) => [item.lat, item.lng] as [number, number]),
    ...props.zones.flatMap((zone) => zone.points.map((item) => [item.lat, item.lng] as [number, number])),
  ]
  if (points.length) {
    map.fitBounds(L.latLngBounds(points), { padding: [46, 46], maxZoom: 15 })
  }
}

defineExpose({ flyTo, resetView, fitAll })

watch(
  () => [props.drones, props.showTracks],
  renderDrones,
  { deep: true },
)
watch(() => props.devices, renderDevices, { deep: true })
watch(() => props.zones, renderZones, { deep: true })
watch(() => props.events, renderEvents, { deep: true })
watch(() => props.currentPosition, renderPosition, { deep: true })
watch(() => props.currentPosition, (position) => position && flyTo(position, 16), { deep: true })
watch(() => [props.draftPoints, props.drawing], renderDraft, { deep: true })

onMounted(async () => {
  await nextTick()
  if (!mapElement.value) return

  map = L.map(mapElement.value, {
    center: props.center,
    zoom: props.zoom,
    zoomControl: false,
    attributionControl: true,
    preferCanvas: true,
  })

  L.tileLayer(
    'https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}',
    {
      subdomains: '1234',
      minZoom: 4,
      maxZoom: 18,
      attribution: '&copy; 高德地图',
    },
  ).addTo(map)

  L.control.zoom({ position: 'bottomright' }).addTo(map)
  ;['zones', 'drones', 'devices', 'events', 'position', 'draft'].forEach((name) => {
    layers[name] = L.layerGroup().addTo(map as L.Map)
  })

  map.on('click', (event: L.LeafletMouseEvent) => {
    if (props.drawing) {
      emit('mapClick', { lat: event.latlng.lat, lng: event.latlng.lng })
    }
  })

  renderAll()
  map.invalidateSize()
  resizeObserver = new ResizeObserver(() => map?.invalidateSize())
  resizeObserver.observe(mapElement.value)
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  map?.remove()
  map = null
})
</script>

<template>
  <div class="real-map" :class="{ 'is-drawing': drawing }">
    <div ref="mapElement" class="map-container" />
    <div class="map-scanline" aria-hidden="true" />
  </div>
</template>

<style scoped lang="less">
.real-map {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 420px;
  overflow: hidden;
  background: #061b27;
}

.map-container {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(rgba(83, 160, 184, 0.08) 1px, transparent 1px),
    linear-gradient(90deg, rgba(83, 160, 184, 0.08) 1px, transparent 1px),
    #061b27;
  background-size: 32px 32px;
}

.map-scanline {
  position: absolute;
  z-index: 450;
  top: 0;
  right: 0;
  left: 0;
  height: 1px;
  background: rgba(var(--accent-rgb), 0.28);
  box-shadow: 0 0 12px rgba(var(--accent-rgb), 0.36);
  opacity: 0.5;
  pointer-events: none;
  animation: scan 7s linear infinite;
}

.is-drawing :deep(.leaflet-container) {
  cursor: crosshair;
}

:deep(.leaflet-container) {
  background: transparent;
  color: var(--ink);
  font-family: var(--font-sans);
}

:deep(.leaflet-tile-pane) {
  filter: saturate(0.62) brightness(0.62) contrast(1.16) hue-rotate(2deg);
}

:deep(.leaflet-control-attribution) {
  background: rgba(4, 18, 27, 0.72);
  color: #7294a1;
  font-size: 9px;

  a {
    color: #8db5c1;
  }
}

:deep(.leaflet-control-zoom) {
  overflow: hidden;
  border: 1px solid var(--border-strong);
  border-radius: 5px;
  box-shadow: none;

  a {
    width: 32px;
    height: 32px;
    border-color: var(--border);
    background: rgba(7, 27, 40, 0.9);
    color: var(--ink-soft);
    font-size: 18px;
    line-height: 31px;

    &:hover {
      background: var(--surface-hover);
      color: var(--accent);
    }
  }
}

:deep(.defense-marker-wrap) {
  background: transparent;
  border: 0;
}

:deep(.defense-marker) {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border: 1px solid rgba(255, 255, 255, 0.56);
  border-radius: 50%;
  background: rgba(4, 18, 27, 0.84);
  box-shadow: 0 0 14px rgba(0, 0, 0, 0.4);

  i {
    display: block;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--accent);
    box-shadow: 0 0 8px var(--accent);
  }
}

:deep(.marker-blacklist) {
  border-color: rgba(255, 100, 100, 0.86);

  i {
    background: var(--danger);
    box-shadow: 0 0 10px var(--danger);
  }

  &::after {
    position: absolute;
    inset: -6px;
    border: 1px solid rgba(255, 100, 100, 0.6);
    border-radius: 50%;
    content: '';
    animation: marker-pulse 1.8s ease-out infinite;
  }
}

:deep(.marker-whitelist) {
  i {
    background: var(--blue);
    box-shadow: 0 0 8px var(--blue);
  }
}

:deep(.marker-device) {
  border-radius: 4px;
  transform: rotate(45deg);

  i {
    width: 7px;
    height: 7px;
    border-radius: 1px;
    background: var(--info);
    box-shadow: 0 0 7px var(--info);
    transform: rotate(-45deg);
  }
}

:deep(.marker-device-strike i) {
  background: var(--danger);
  box-shadow: 0 0 7px var(--danger);
}

:deep(.marker-device-integrated i) {
  background: var(--warning);
  box-shadow: 0 0 7px var(--warning);
}

:deep(.marker-device-radar i) {
  background: var(--blue);
  box-shadow: 0 0 7px var(--blue);
}

:deep(.marker-event) {
  width: 22px;
  height: 22px;
  border-radius: 5px;
  animation: marker-pulse 1.8s ease-out infinite;

  i {
    width: 6px;
    height: 6px;
    border-radius: 1px;
    background: var(--warning);
  }
}

:deep(.marker-event-critical i) {
  background: var(--danger);
  box-shadow: 0 0 9px var(--danger);
}

:deep(.marker-position) {
  border-color: #9ac8ff;
  background: rgba(33, 104, 188, 0.82);

  i {
    width: 9px;
    height: 9px;
    background: #fff;
    box-shadow: 0 0 10px #58a6ff;
  }
}

:deep(.defense-tooltip) {
  padding: 5px 7px;
  border: 1px solid var(--border-strong);
  border-radius: 4px;
  background: rgba(4, 18, 27, 0.94);
  color: var(--ink);
  font-size: 10px;
  font-weight: 600;
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.34);

  &::before {
    display: none;
  }
}

@keyframes scan {
  from {
    transform: translateY(-10px);
  }

  to {
    transform: translateY(100vh);
  }
}

@keyframes marker-pulse {
  0% {
    opacity: 0.8;
    transform: scale(0.76);
  }

  100% {
    opacity: 0;
    transform: scale(1.45);
  }
}
</style>
