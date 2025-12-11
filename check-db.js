import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

console.log('📊 Estado actual de la base de datos:\n');

const ventasPath = path.join(__dirname, 'ventas.json');
const cotizacionesPath = path.join(__dirname, 'cotizaciones.json');

try {
  const ventas = JSON.parse(fs.readFileSync(ventasPath, 'utf8'));
  const cotizaciones = JSON.parse(fs.readFileSync(cotizacionesPath, 'utf8'));
  
  console.log(`💰 Ventas guardadas: ${ventas.length}`);
  if (ventas.length > 0) {
    ventas.forEach((v, i) => {
      console.log(`   [${i+1}] ${v.nombreCompleto || v.cliente} - $${v.total.toLocaleString('es-CL')} (${v.material})`);
    });
  }
  
  console.log(`\n📋 Cotizaciones pendientes: ${cotizaciones.length}`);
  if (cotizaciones.length > 0) {
    cotizaciones.forEach((c, i) => {
      console.log(`   [${i+1}] ${c.cliente} - $${c.total.toLocaleString('es-CL')} (${c.estado})`);
    });
  }
} catch (error) {
  console.error('❌ Error al leer BD:', error.message);
}
