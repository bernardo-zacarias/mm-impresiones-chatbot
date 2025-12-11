import fs from 'fs/promises';

async function verAgendamientos() {
  try {
    const data = await fs.readFile('./agendamientos.json', 'utf-8');
    const agendamientos = JSON.parse(data);

    if (agendamientos.length === 0) {
      console.log('\n📅 No hay agendamientos registrados\n');
      return;
    }

    console.log('\n📅 ===== AGENDAMIENTOS CON EJECUTIVO =====\n');

    // Agrupar por estado
    const pendientes = agendamientos.filter(a => a.estado === 'pendiente');
    const completados = agendamientos.filter(a => a.estado === 'completado');

    if (pendientes.length > 0) {
      console.log('🔔 PENDIENTES:\n');
      pendientes.forEach((agendamiento, index) => {
        const fecha = new Date(agendamiento.fecha).toLocaleString('es-CL');
        console.log(`${index + 1}. [${fecha}]`);
        console.log(`   📞 Teléfono: ${agendamiento.telefono}`);
        console.log(`   👤 Nombre: ${agendamiento.nombreCompleto}`);
        console.log(`   📝 Consulta: ${agendamiento.descripcion}`);
        console.log(`   🆔 ID: ${agendamiento.id}`);
        console.log('');
      });
    }

    if (completados.length > 0) {
      console.log('✅ COMPLETADOS:\n');
      completados.forEach((agendamiento, index) => {
        const fecha = new Date(agendamiento.fecha).toLocaleString('es-CL');
        console.log(`${index + 1}. [${fecha}]`);
        console.log(`   📞 Teléfono: ${agendamiento.telefono}`);
        console.log(`   👤 Nombre: ${agendamiento.nombreCompleto}`);
        console.log(`   📝 Consulta: ${agendamiento.descripcion}`);
        console.log('');
      });
    }

    console.log(`\n📊 Total: ${agendamientos.length} agendamientos (${pendientes.length} pendientes, ${completados.length} completados)\n`);

  } catch (error) {
    if (error.code === 'ENOENT') {
      console.log('\n📅 No hay agendamientos registrados\n');
    } else {
      console.error('Error al leer agendamientos:', error);
    }
  }
}

verAgendamientos();
