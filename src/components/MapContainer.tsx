import React from 'react'
import { MapView } from './MapView'

export const MapContainer: React.FC<React.ComponentProps<typeof MapView>> = (
  props,
) => {
  return <MapView {...props} />
}

export default MapContainer
