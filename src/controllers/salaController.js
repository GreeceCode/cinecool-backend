const salaRepository = require('../repositories/salaRepository');

const MAX_FILAS = 26; // A-Z
const MAX_ASIENTOS_POR_FILA = 40;

const validarId = (valor) => {
  const id = Number(valor);
  return Number.isInteger(id) && id > 0 ? id : null;
};

const validarSala = (body = {}, { permitirGrilla = false } = {}) => {
  const nombre = String(body.nombre ?? '').trim();
  const tipo = String(body.tipo ?? '').trim();

  if (!nombre || nombre.length > 50) {
    return { error: 'El nombre es obligatorio y debe tener máximo 50 caracteres' };
  }
  if (!tipo || tipo.length > 30) {
    return { error: 'El tipo de sala es obligatorio y debe tener máximo 30 caracteres (ej: 2D, 3D, VIP)' };
  }

  const data = { nombre, tipo, filas: 0, asientosPorFila: 0 };

  if (permitirGrilla && (body.filas !== undefined || body.asientos_por_fila !== undefined)) {
    const filas = Number(body.filas);
    const porFila = Number(body.asientos_por_fila);
    if (!Number.isInteger(filas) || filas < 1 || filas > MAX_FILAS) {
      return { error: `filas debe ser un entero entre 1 y ${MAX_FILAS}` };
    }
    if (!Number.isInteger(porFila) || porFila < 1 || porFila > MAX_ASIENTOS_POR_FILA) {
      return { error: `asientos_por_fila debe ser un entero entre 1 y ${MAX_ASIENTOS_POR_FILA}` };
    }
    data.filas = filas;
    data.asientosPorFila = porFila;
  }

  return { data };
};

const listarSalas = async (req, res) => {
  try {
    res.json(await salaRepository.getAll());
  } catch (error) {
    console.error('Error al listar salas:', error);
    res.status(500).json({ message: 'Error al obtener las salas' });
  }
};

const obtenerSala = async (req, res) => {
  try {
    const id = validarId(req.params.id);
    if (!id) return res.status(400).json({ message: 'ID inválido' });

    const sala = await salaRepository.getById(id);
    if (!sala) return res.status(404).json({ message: 'Sala no encontrada' });
    res.json(sala);
  } catch (error) {
    console.error('Error al obtener la sala:', error);
    res.status(500).json({ message: 'Error al obtener la sala' });
  }
};

// POST /api/salas { nombre, tipo, filas?, asientos_por_fila? }
// Si se envían filas y asientos_por_fila se genera la grilla de asientos (A1, A2, … B1, …).
const crearSala = async (req, res) => {
  try {
    const { data, error } = validarSala(req.body, { permitirGrilla: true });
    if (error) return res.status(400).json({ message: error });

    if (await salaRepository.existeNombre(data.nombre)) {
      return res.status(409).json({ message: `Ya existe una sala llamada "${data.nombre}"` });
    }

    const id = await salaRepository.create(data);
    res.status(201).json(await salaRepository.getById(id));
  } catch (error) {
    console.error('Error al crear sala:', error);
    res.status(500).json({ message: 'Error al registrar la sala' });
  }
};

const actualizarSala = async (req, res) => {
  try {
    const id = validarId(req.params.id);
    if (!id) return res.status(400).json({ message: 'ID inválido' });

    const { data, error } = validarSala(req.body);
    if (error) return res.status(400).json({ message: error });

    const existe = await salaRepository.getById(id);
    if (!existe) return res.status(404).json({ message: 'Sala no encontrada' });

    if (await salaRepository.existeNombre(data.nombre, id)) {
      return res.status(409).json({ message: `Ya existe otra sala llamada "${data.nombre}"` });
    }

    await salaRepository.update(id, data);
    res.json(await salaRepository.getById(id));
  } catch (error) {
    console.error('Error al actualizar sala:', error);
    res.status(500).json({ message: 'Error al actualizar la sala' });
  }
};

const eliminarSala = async (req, res) => {
  try {
    const id = validarId(req.params.id);
    if (!id) return res.status(400).json({ message: 'ID inválido' });

    const sala = await salaRepository.getById(id);
    if (!sala) return res.status(404).json({ message: 'Sala no encontrada' });

    if (sala.funciones > 0) {
      return res.status(409).json({
        message: `No se puede eliminar la sala "${sala.nombre}": tiene ${sala.funciones} función(es) asociada(s).`,
      });
    }

    await salaRepository.remove(id);
    res.json({ message: 'Sala eliminada correctamente' });
  } catch (error) {
    console.error('Error al eliminar sala:', error);
    res.status(500).json({ message: 'Error al eliminar la sala' });
  }
};

module.exports = { listarSalas, obtenerSala, crearSala, actualizarSala, eliminarSala };
