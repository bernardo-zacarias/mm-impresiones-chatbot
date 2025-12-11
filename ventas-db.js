import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class VentasDB {
  constructor() {
    this.dbPath = path.join(__dirname, 'ventas.json');
    this.cotizacionesPath = path.join(__dirname, 'cotizaciones.json');
    this.initDB();
  }

  initDB() {
    // Inicializar archivo de ventas
    if (!fs.existsSync(this.dbPath)) {
      fs.writeFileSync(this.dbPath, JSON.stringify([], null, 2));
    }
    // Inicializar archivo de cotizaciones
    if (!fs.existsSync(this.cotizacionesPath)) {
      fs.writeFileSync(this.cotizacionesPath, JSON.stringify([], null, 2));
    }
  }

  // Guardar cotización
  guardarCotizacion(cotizacion) {
    try {
      console.log('💾 [guardarCotizacion] Iniciando guardar:', cotizacion);
      const cotizaciones = JSON.parse(fs.readFileSync(this.cotizacionesPath, 'utf8'));
      const nuevaCotizacion = {
        id: Date.now(),
        fecha: new Date().toISOString(),
        cliente: cotizacion.cliente,
        telefono: cotizacion.telefono,
        material: cotizacion.material,
        medidas: cotizacion.medidas,
        metrosCuadrados: cotizacion.metrosCuadrados,
        precioImpresion: cotizacion.precioImpresion,
        diseño: cotizacion.diseño,
        precioDespacho: cotizacion.precioDespacho,
        comuna: cotizacion.comuna,
        total: cotizacion.total,
        estado: 'pendiente'
      };
      cotizaciones.push(nuevaCotizacion);
      fs.writeFileSync(this.cotizacionesPath, JSON.stringify(cotizaciones, null, 2));
      console.log(`✅ [guardarCotizacion] Guardado exitoso. ID: ${nuevaCotizacion.id}`);
      return nuevaCotizacion.id;
    } catch (error) {
      console.error('❌ [guardarCotizacion] Error:', error.message);
      console.error('   Stack:', error.stack);
      return null;
    }
  }

  // Confirmar venta (mover de cotización a venta)
  confirmarVenta(cotizacionId, nombreCompleto = '', direccion = '') {
    try {
      console.log(`📦 [confirmarVenta] Iniciando con ID: ${cotizacionId}, nombre: ${nombreCompleto}, dirección: ${direccion}`);
      const cotizaciones = JSON.parse(fs.readFileSync(this.cotizacionesPath, 'utf8'));
      const ventas = JSON.parse(fs.readFileSync(this.dbPath, 'utf8'));

      const index = cotizaciones.findIndex(c => c.id === cotizacionId);
      console.log(`   Índice encontrado en cotizaciones: ${index}`);
      
      if (index === -1) {
        console.log(`   ❌ No se encontró la cotización con ID: ${cotizacionId}`);
        return false;
      }

      const cotizacion = cotizaciones[index];
      console.log(`   📝 Cotización a mover:`, cotizacion);
      
      // Verificar si ya existe una venta con el mismo ID (evitar duplicados)
      const yaExiste = ventas.some(v => v.id === cotizacionId);
      if (yaExiste) {
        console.log('⚠️  Venta duplicada evitada:', cotizacionId);
        cotizaciones.splice(index, 1);
        fs.writeFileSync(this.cotizacionesPath, JSON.stringify(cotizaciones, null, 2));
        return true;
      }
      
      const venta = {
        ...cotizacion,
        nombreCompleto: nombreCompleto || cotizacion.cliente,
        direccion: direccion || 'No especificada',
        fechaVenta: new Date().toISOString(),
        estado: 'vendido'
      };

      console.log(`   ✅ Venta a guardar:`, venta);
      ventas.push(venta);
      cotizaciones.splice(index, 1);

      console.log(`   💾 Escribiendo archivos...`);
      fs.writeFileSync(this.dbPath, JSON.stringify(ventas, null, 2));
      fs.writeFileSync(this.cotizacionesPath, JSON.stringify(cotizaciones, null, 2));
      
      console.log(`   ✅ [confirmarVenta] Éxito. Venta guardada en ventas.json`);
      return true;
    } catch (error) {
      console.error('❌ [confirmarVenta] Error:', error.message);
      console.error('   Stack:', error.stack);
      return false;
    }
  }

  // Cancelar cotización
  cancelarCotizacion(cotizacionId) {
    try {
      const cotizaciones = JSON.parse(fs.readFileSync(this.cotizacionesPath, 'utf8'));
      const index = cotizaciones.findIndex(c => c.id === cotizacionId);
      if (index === -1) return false;

      cotizaciones[index].estado = 'cancelado';
      fs.writeFileSync(this.cotizacionesPath, JSON.stringify(cotizaciones, null, 2));
      return true;
    } catch (error) {
      console.error('Error al cancelar cotización:', error);
      return false;
    }
  }

  // Obtener todas las ventas
  obtenerVentas() {
    try {
      return JSON.parse(fs.readFileSync(this.dbPath, 'utf8'));
    } catch (error) {
      console.error('Error al obtener ventas:', error);
      return [];
    }
  }

  // Obtener todas las cotizaciones
  obtenerCotizaciones() {
    try {
      return JSON.parse(fs.readFileSync(this.cotizacionesPath, 'utf8'));
    } catch (error) {
      console.error('Error al obtener cotizaciones:', error);
      return [];
    }
  }

  // Obtener cotización por ID
  obtenerCotizacion(cotizacionId) {
    try {
      const cotizaciones = JSON.parse(fs.readFileSync(this.cotizacionesPath, 'utf8'));
      return cotizaciones.find(c => c.id === cotizacionId);
    } catch (error) {
      console.error('Error al obtener cotización:', error);
      return null;
    }
  }

  // Estadísticas
  obtenerEstadisticas() {
    try {
      const ventas = this.obtenerVentas();
      const cotizaciones = this.obtenerCotizaciones();

      const totalVentas = ventas.reduce((sum, v) => sum + v.total, 0);
      const ventasHoy = ventas.filter(v => {
        const fecha = new Date(v.fechaVenta);
        const hoy = new Date();
        return fecha.toDateString() === hoy.toDateString();
      }).length;

      return {
        totalVentas: ventas.length,
        totalCotizaciones: cotizaciones.filter(c => c.estado === 'pendiente').length,
        montoTotal: totalVentas,
        ventasHoy: ventasHoy
      };
    } catch (error) {
      console.error('Error al obtener estadísticas:', error);
      return null;
    }
  }

  // Agendar ejecutivo (para palomas a medida o consultas especiales)
  agendarEjecutivo(nombre, telefono, solicitud) {
    try {
      const agendamientosPath = path.join(__dirname, 'agendamientos.json');
      let agendamientos = [];
      
      if (fs.existsSync(agendamientosPath)) {
        agendamientos = JSON.parse(fs.readFileSync(agendamientosPath, 'utf8'));
      }
      
      const nuevoAgendamiento = {
        id: Date.now(),
        fecha: new Date().toISOString(),
        nombre: nombre,
        telefono: telefono,
        solicitud: solicitud,
        estado: 'pendiente',
        ejecutivoAsignado: null
      };
      
      agendamientos.push(nuevoAgendamiento);
      fs.writeFileSync(agendamientosPath, JSON.stringify(agendamientos, null, 2));
      
      console.log(`✅ [agendarEjecutivo] Agendamiento creado. ID: ${nuevoAgendamiento.id}`);
      return nuevoAgendamiento.id;
    } catch (error) {
      console.error('❌ [agendarEjecutivo] Error:', error.message);
      return null;
    }
  }
}

export default VentasDB;
