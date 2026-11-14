/**
 * Provincias argentinas (códigos de 2 dígitos del INDEC, como las devuelve GET /api/provincias, ordenadas
 * por nombre) y localidades de las provincias que usan los colectivos de los fixtures. Los ids de localidad
 * son de demostración: no coinciden con los del servicio Geo real.
 */

export const provincias = [
  { id: '06', nombre: 'Buenos Aires' },
  { id: '10', nombre: 'Catamarca' },
  { id: '22', nombre: 'Chaco' },
  { id: '26', nombre: 'Chubut' },
  { id: '02', nombre: 'Ciudad Autónoma de Buenos Aires' },
  { id: '14', nombre: 'Córdoba' },
  { id: '18', nombre: 'Corrientes' },
  { id: '30', nombre: 'Entre Ríos' },
  { id: '34', nombre: 'Formosa' },
  { id: '38', nombre: 'Jujuy' },
  { id: '42', nombre: 'La Pampa' },
  { id: '46', nombre: 'La Rioja' },
  { id: '50', nombre: 'Mendoza' },
  { id: '54', nombre: 'Misiones' },
  { id: '58', nombre: 'Neuquén' },
  { id: '62', nombre: 'Río Negro' },
  { id: '66', nombre: 'Salta' },
  { id: '70', nombre: 'San Juan' },
  { id: '74', nombre: 'San Luis' },
  { id: '78', nombre: 'Santa Cruz' },
  { id: '82', nombre: 'Santa Fe' },
  { id: '86', nombre: 'Santiago del Estero' },
  { id: '94', nombre: 'Tierra del Fuego, Antártida e Islas del Atlántico Sur' },
  { id: '90', nombre: 'Tucumán' },
];

/** Localidades por id de provincia. El resto de las provincias existe pero no tiene localidades cargadas. */
export const localidadesPorProvincia = {
  '02': [
    { id: '0200101001', nombre: 'Liniers', municipio: null },
    { id: '0200101002', nombre: 'Villa Crespo', municipio: null },
  ],
  14: [
    {
      id: '1402101001',
      nombre: 'Alta Gracia',
      municipio: { id: '140210', nombre: 'Alta Gracia' },
    },
    { id: '1401401001', nombre: 'Córdoba', municipio: { id: '140140', nombre: 'Córdoba' } },
  ],
  50: [
    { id: '5001401001', nombre: 'Mendoza', municipio: { id: '500140', nombre: 'Capital' } },
    { id: '5001601001', nombre: 'Godoy Cruz', municipio: { id: '500160', nombre: 'Godoy Cruz' } },
  ],
  54: [
    { id: '5402801001', nombre: 'Posadas', municipio: { id: '540280', nombre: 'Posadas' } },
    { id: '5400801001', nombre: 'Oberá', municipio: { id: '540080', nombre: 'Oberá' } },
  ],
  58: [
    { id: '5802101001', nombre: 'Neuquén', municipio: { id: '580210', nombre: 'Neuquén' } },
    { id: '5802801001', nombre: 'Plottier', municipio: { id: '580280', nombre: 'Plottier' } },
  ],
  82: [
    { id: '8202101001', nombre: 'Rosario', municipio: { id: '820210', nombre: 'Rosario' } },
    { id: '8201401001', nombre: 'Santa Fe', municipio: { id: '820140', nombre: 'Santa Fe' } },
  ],
  90: [
    {
      id: '9001401001',
      nombre: 'San Miguel de Tucumán',
      municipio: { id: '900140', nombre: 'San Miguel de Tucumán' },
    },
    { id: '9001601001', nombre: 'Yerba Buena', municipio: { id: '900160', nombre: 'Yerba Buena' } },
  ],
};

/** Arma la ubicación de un colectivo (forma del DTO) a partir de una localidad de este archivo. */
export const ubicacionDeLocalidad = (provinciaId, localidadId) => {
  const provincia = provincias.find((p) => p.id === provinciaId);
  const localidad = localidadesPorProvincia[provinciaId]?.find((l) => l.id === localidadId);
  if (!provincia || !localidad) return null;
  return {
    provincia: { id: provincia.id, nombre: provincia.nombre },
    municipio: localidad.municipio ? { ...localidad.municipio } : null,
    localidad: { id: localidad.id, nombre: localidad.nombre },
  };
};
