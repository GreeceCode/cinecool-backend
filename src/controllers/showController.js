const showRepository = require('../repositories/showRepository');
const movieRepository = require('../repositories/movieRepository');
const salaRepository = require('../repositories/salaRepository');
const { normalizarFecha, normalizarFechaHora } = require('../utils/fechas');

const PRECIO_MAX = 9999.99;

const validarId = (valor) => {
  const id = Number(valor);
  return Number.isInteger(id) && id > 0 ? id : null;
};

const esPasado = (fechaHora) => new Date(fechaHora.replace(' ', 'T')) < new Date();

const validarFuncion = (body = {}) => {
  const idPelicula = validarId(body.id_pelicula);
  const idSala = validarId(body.id_sala);
  const fechaHora = normalizarFechaHora(body.fecha_hora);
  const precio = Number(body.precio);

  if (!idPelicula) return { error: 'Selecciona una película válida (id_pelicula)' };
  if (!idSala) return { error: 'Selecciona una sala válida (id_sala)' };
  if (!fechaHora) return { error: 'La fecha y hora debe tener el formato YYYY-MM-DDTHH:mm' };
  if (!Number.isFinite(precio) || precio <= 0 || precio > PRECIO_MAX) {
    return { error: `El precio debe ser un número mayor a 0 y máximo ${PRECIO_MAX}` };
  }

  return {
    data: {
      id_pelicula: idPelicula,
      id_sala: idSala,
      fecha_hora: fechaHora,
      precio: Math.round(precio * 100) / 100,
    },
  };
};

// Reglas de negocio compartidas por crear / modificar / reactivar.
// Devuelve { status, message } si algo falla, o { pelicula, sala } si todo está bien.
const validarReglas = async (data, { excluirId = 0, verificarConflicto = true } = {}) => {
  const pelicula = await movieRepository.getById(data.id_pelicula);
  if (!pelicula) return { status: 404, message: 'La película seleccionada no existe' };

  const sala = await salaRepository.getById(data.id_sala);
  if (!sala) return { status: 404, message: 'La sala seleccionada no existe' };
  if (sala.capacidad === 0) {
    return { status: 400, message: `La sala "${sala.nombre}" no tiene asientos registrados` };
  }

  if (data.fecha_hora.slice(0, 10) < pelicula.fecha_estreno) {
    return {
      status: 400,
      message: `La función no puede ser antes del estreno (${pelicula.fecha_estreno})`,
    };
  }

  if (verificarConflicto) {
    const conflicto = await showRepository.buscarConflicto({
      idSala: data.id_sala,
      fechaHora: data.fecha_hora,
      duracion: pelicula.duracion,
      excluirId,
    });
    if (conflicto) {
      return {
        status: 409,
        message: `La sala "${sala.nombre}" ya está ocupada por "${conflicto.pelicula}" (${conflicto.fecha_hora.replace('T', ' ').slice(0, 16)}). Considera la duración (${pelicula.duracion} min) y ${showRepository.MINUTOS_LIMPIEZA} min de limpieza.`,
      };
    }
  }

  return { pelicula, sala };
};

// GET /api/shows/inventory?fechaInicio=&fechaFin=&id_pelicula=&id_sala=&incluirInactivas=true
// Control de aforo: capacidad, vendidos y disponibles por función y sala.
const inventario = async (req, res) => {
  try {
    const { fechaInicio, fechaFin, id_pelicula, id_sala, incluirInactivas } = req.query;

    const inicio = fechaInicio ? normalizarFecha(fechaInicio) : null;
    const fin = fechaFin ? normalizarFecha(fechaFin) : null;
    if ((fechaInicio && !inicio) || (fechaFin && !fin)) {
      return res.status(400).json({ message: 'Las fechas deben tener el formato YYYY-MM-DD y ser válidas' });
    }
    if (inicio && fin && inicio > fin) {
      return res.status(400).json({ message: 'fechaInicio no puede ser posterior a fechaFin' });
    }
    if (id_pelicula && !validarId(id_pelicula)) {
      return res.status(400).json({ message: 'id_pelicula inválido' });
    }
    if (id_sala && !validarId(id_sala)) {
      return res.status(400).json({ message: 'id_sala inválido' });
    }

    const funciones = await showRepository.inventario({
      fechaInicio: inicio,
      fechaFin: fin,
      idPelicula: validarId(id_pelicula),
      idSala: validarId(id_sala),
      incluirInactivas: incluirInactivas === 'true',
    });

    const activas = funciones.filter((f) => f.activa);
    const resumen = {
      total_funciones: funciones.length,
      funciones_activas: activas.length,
      capacidad_total: activas.reduce((acc, f) => acc + f.capacidad, 0),
      entradas_vendidas: activas.reduce((acc, f) => acc + f.vendidos, 0),
      entradas_disponibles: activas.reduce((acc, f) => acc + f.disponibles, 0),
      funciones_agotadas: activas.filter((f) => f.estado_stock === 'agotada').length,
    };

    res.json({ resumen, funciones });
  } catch (error) {
    console.error('Error al consultar el inventario:', error);
    res.status(500).json({ message: 'Error al consultar el inventario de funciones' });
  }
};

const obtenerFuncion = async (req, res) => {
  try {
    const id = validarId(req.params.id);
    if (!id) return res.status(400).json({ message: 'ID inválido' });

    const funcion = await showRepository.getById(id);
    if (!funcion) return res.status(404).json({ message: 'Función no encontrada' });
    res.json(funcion);
  } catch (error) {
    console.error('Error al obtener la función:', error);
    res.status(500).json({ message: 'Error al obtener la función' });
  }
};

const crearFuncion = async (req, res) => {
  try {
    const { data, error } = validarFuncion(req.body);
    if (error) return res.status(400).json({ message: error });

    if (esPasado(data.fecha_hora)) {
      return res.status(400).json({ message: 'No se puede programar una función en una fecha pasada' });
    }

    const regla = await validarReglas(data);
    if (regla.status) return res.status(regla.status).json({ message: regla.message });

    const id = await showRepository.create(data);
    res.status(201).json(await showRepository.getById(id));
  } catch (error) {
    console.error('Error al crear la función:', error);
    res.status(500).json({ message: 'Error al registrar la función' });
  }
};

const actualizarFuncion = async (req, res) => {
  try {
    const id = validarId(req.params.id);
    if (!id) return res.status(400).json({ message: 'ID inválido' });

    const { data, error } = validarFuncion(req.body);
    if (error) return res.status(400).json({ message: error });

    const actual = await showRepository.getById(id);
    if (!actual) return res.status(404).json({ message: 'Función no encontrada' });

    const cambioFecha = data.fecha_hora.replace(' ', 'T').slice(0, 16) !== actual.fecha_hora.slice(0, 16);
    if (cambioFecha && esPasado(data.fecha_hora)) {
      return res.status(400).json({ message: 'No se puede mover la función a una fecha pasada' });
    }

    // Las entradas vendidas están ligadas a los asientos de la sala: no se puede cambiar de sala.
    if (actual.detalles > 0 && data.id_sala !== actual.id_sala) {
      return res.status(409).json({
        message: `No se puede cambiar de sala: la función ya tiene ${actual.detalles} entrada(s) registrada(s).`,
      });
    }
    if (actual.detalles > 0 && data.id_pelicula !== actual.id_pelicula) {
      return res.status(409).json({
        message: `No se puede cambiar la película: la función ya tiene ${actual.detalles} entrada(s) registrada(s).`,
      });
    }

    const regla = await validarReglas(data, { excluirId: id, verificarConflicto: actual.activa });
    if (regla.status) return res.status(regla.status).json({ message: regla.message });

    await showRepository.update(id, data);
    res.json(await showRepository.getById(id));
  } catch (error) {
    console.error('Error al actualizar la función:', error);
    res.status(500).json({ message: 'Error al actualizar la función' });
  }
};

// PATCH /api/shows/:id/estado  { "activa": true | false }
const cambiarEstado = async (req, res) => {
  try {
    const id = validarId(req.params.id);
    if (!id) return res.status(400).json({ message: 'ID inválido' });

    if (typeof req.body?.activa !== 'boolean') {
      return res.status(400).json({ message: 'El campo "activa" debe ser true o false' });
    }
    const activa = req.body.activa;

    const funcion = await showRepository.getById(id);
    if (!funcion) return res.status(404).json({ message: 'Función no encontrada' });

    // Al reactivar hay que volver a comprobar que la sala siga libre a esa hora.
    if (activa && !funcion.activa) {
      const regla = await validarReglas(
        {
          id_pelicula: funcion.id_pelicula,
          id_sala: funcion.id_sala,
          fecha_hora: funcion.fecha_hora.replace('T', ' '),
        },
        { excluirId: id }
      );
      if (regla.status) return res.status(regla.status).json({ message: regla.message });
    }

    await showRepository.setActiva(id, activa);
    res.json(await showRepository.getById(id));
  } catch (error) {
    console.error('Error al cambiar el estado de la función:', error);
    res.status(500).json({ message: 'Error al cambiar el estado de la función' });
  }
};

const eliminarFuncion = async (req, res) => {
  try {
    const id = validarId(req.params.id);
    if (!id) return res.status(400).json({ message: 'ID inválido' });

    const funcion = await showRepository.getById(id);
    if (!funcion) return res.status(404).json({ message: 'Función no encontrada' });

    if (funcion.detalles > 0) {
      return res.status(409).json({
        message: `No se puede eliminar: tiene ${funcion.detalles} entrada(s) registrada(s). Desactívala en su lugar.`,
      });
    }

    await showRepository.remove(id);
    res.json({ message: 'Función eliminada correctamente' });
  } catch (error) {
    console.error('Error al eliminar la función:', error);
    res.status(500).json({ message: 'Error al eliminar la función' });
  }
};

module.exports = {
  inventario,
  obtenerFuncion,
  crearFuncion,
  actualizarFuncion,
  cambiarEstado,
  eliminarFuncion,
};
