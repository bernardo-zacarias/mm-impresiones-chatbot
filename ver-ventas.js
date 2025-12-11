import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('\n╔══════════════════════════════════════════════════════════════╗');
console.log('║         📊 REPORTE DE VENTAS - MM IMPRESIONES              ║');
console.log('╚══════════════════════════════════════════════════════════════╝\n');

// Leer ventas
const ventasPath = path.join(__dirname, 'ventas.json');
const cotizacionesPath = path.join(__dirname, 'cotizaciones.json');

let ventas = [];
let cotizaciones = [];

try {
  ventas = JSON.parse(fs.readFileSync(ventasPath, 'utf8'));
  cotizaciones = JSON.parse(fs.readFileSync(cotizacionesPath, 'utf8'));
} catch (error) {
  console.error('❌ Error al leer archivos:', error.message);
  process.exit(1);
}

// Estadísticas generales
console.log('📈 ESTADÍSTICAS GENERALES:');
console.log('─'.repeat(60));
console.log(`   Total de ventas confirmadas: ${ventas.length}`);
console.log(`   Cotizaciones pendientes: ${cotizaciones.filter(c => c.estado === 'pendiente').length}`);
console.log(`   Cotizaciones canceladas: ${cotizaciones.filter(c => c.estado === 'cancelado').length}`);

const totalVentas = ventas.reduce((sum, v) => sum + v.total, 0);
console.log(`   Monto total vendido: $${totalVentas.toLocaleString('es-CL')}`);
console.log('');

// Ventas del día
const hoy = new Date().toDateString();
const ventasHoy = ventas.filter(v => {
  const fecha = new Date(v.fechaVenta);
  return fecha.toDateString() === hoy;
});

console.log(`📅 VENTAS DE HOY (${ventasHoy.length}):`);
console.log('─'.repeat(60));
if (ventasHoy.length > 0) {
  ventasHoy.forEach((v, i) => {
    const hora = new Date(v.fechaVenta).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' });
    console.log(`\n   ${i + 1}. [${hora}] ${v.nombreCompleto || v.cliente}`);
    console.log(`      📞 ${v.telefono}`);
    console.log(`      📦 ${v.material} - ${v.medidas} (${v.metrosCuadrados}m²)`);
    console.log(`      💵 Total: $${v.total.toLocaleString('es-CL')}`);
    if (v.direccion && v.direccion !== 'No especificada') {
      console.log(`      📍 ${v.direccion}`);
    }
  });
} else {
  console.log('   No hay ventas registradas hoy.');
}
console.log('');

// Todas las ventas
if (ventas.length > 0) {
  console.log('💰 HISTORIAL DE VENTAS:');
  console.log('─'.repeat(60));
  
  // Agrupar por fecha
  const ventasPorFecha = {};
  ventas.forEach(v => {
    const fecha = new Date(v.fechaVenta).toLocaleDateString('es-CL');
    if (!ventasPorFecha[fecha]) {
      ventasPorFecha[fecha] = [];
    }
    ventasPorFecha[fecha].push(v);
  });
  
  // Mostrar por fecha
  Object.keys(ventasPorFecha).sort((a, b) => new Date(b) - new Date(a)).forEach(fecha => {
    console.log(`\n📅 ${fecha}`);
    console.log('─'.repeat(60));
    
    ventasPorFecha[fecha].forEach((v, i) => {
      const hora = new Date(v.fechaVenta).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' });
      
      console.log(`\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
      console.log(`  VENTA #${i + 1} - ${hora}`);
      console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
      
      // Datos del cliente
      console.log(`\n  👤 CLIENTE:`);
      console.log(`     Nombre: ${v.nombreCompleto || v.cliente || 'N/A'}`);
      console.log(`     Teléfono: ${v.telefono || 'N/A'}`);
      if (v.direccion && v.direccion !== 'No especificada') {
        console.log(`     Dirección: ${v.direccion}`);
      }
      
      // Detalles del producto
      console.log(`\n  📦 PRODUCTO:`);
      console.log(`     Material: ${v.material || 'N/A'}`);
      console.log(`     Medidas: ${v.medidas || 'N/A'}`);
      console.log(`     Metros cuadrados: ${v.metrosCuadrados || 0} m²`);
      console.log(`     Diseño incluido: ${v.diseño ? 'Sí' : 'No'}`);
      
      // Detalles de entrega
      console.log(`\n  🚚 DESPACHO:`);
      console.log(`     Comuna: ${v.comuna || 'Retiro en local'}`);
      
      const precioDesp = v.precioDespacho || 0;
      if (precioDesp === 0) {
        console.log(`     Costo: Gratis / Retiro en local`);
      } else {
        console.log(`     Costo: $${precioDesp.toLocaleString('es-CL')}`);
      }
      
      // Precios
      const precioImp = v.precioImpresion || 0;
      const totalVenta = v.total || 0;
      
      console.log(`\n  💰 RESUMEN DE PAGO:`);
      console.log(`     Impresión: $${precioImp.toLocaleString('es-CL')}`);
      console.log(`     Despacho: $${precioDesp.toLocaleString('es-CL')}`);
      console.log(`     ─────────────────────────────`);
      console.log(`     TOTAL: $${totalVenta.toLocaleString('es-CL')}`);
    });
  });
  console.log('');
}

// Cotizaciones pendientes
const pendientes = cotizaciones.filter(c => c.estado === 'pendiente');
if (pendientes.length > 0) {
  console.log('⏳ COTIZACIONES PENDIENTES:');
  console.log('─'.repeat(60));
  pendientes.forEach((c, i) => {
    const fecha = new Date(c.fecha);
    console.log(`\n   ${i + 1}. ${fecha.toLocaleDateString('es-CL')} - ${fecha.toLocaleTimeString('es-CL')}`);
    console.log(`      ID: ${c.id}`);
    console.log(`      Cliente: ${c.cliente}`);
    console.log(`      Teléfono: ${c.telefono}`);
    console.log(`      Total cotizado: $${c.total.toLocaleString('es-CL')}`);
  });
  console.log('');
}

console.log('╔══════════════════════════════════════════════════════════════╗');
console.log('║                    FIN DEL REPORTE                           ║');
console.log('╚══════════════════════════════════════════════════════════════╝\n');
