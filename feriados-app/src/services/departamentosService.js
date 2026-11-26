import axios from 'axios';
import { BASE_URL } from './url.js';

export const consultarPermisoAsociacion = async () => (await api.get("/permiso-asociacion", { withCredentials: true })).data;

const api = axios.create({
  baseURL: `${BASE_URL}/solicitudes/departamentos`
});

export const flattenTree = (nodes) => nodes.flatMap(node => [node, ...flattenTree(node.dependencias || [])]);

export const getDepartamentosList = async () => {
  try {
    const response = await api.get(`/list`);
    return response
  } catch (error) {
    console.error('Error al obtener los departamentos:', error);
    throw error;
  }
};

const VIGENCIA_BUZONES_MS = 60_000;
let cacheBuzones;

const consultarBuzonesJefatura = async (rut) => {
  try {
    const { data } = await api.get('/jefaturas', { params: { rut } });
    return data.map(({ id, nombreDepartamento }) => ({ id, nombre: nombreDepartamento }));
  } catch (error) {
    if (error.response?.status !== 404) throw error;
    const { data } = await api.get('/list');
    if (!Array.isArray(data)) return [];
    const asignados = flattenTree(data).filter(depto => String(depto.rutJefe) === String(rut));
    return [...new Map(asignados.map(({ id, nombre }) => [String(id), { id, nombre }])).values()];
  }
};

export const getBuzonesJefatura = (rut) => {
  const clave = String(rut);
  if (cacheBuzones?.rut === clave && cacheBuzones.vence > Date.now()) {
    return cacheBuzones.consulta;
  }

  const entrada = { rut: clave, vence: Infinity };
  entrada.consulta = consultarBuzonesJefatura(clave).then(buzones => {
    entrada.vence = Date.now() + VIGENCIA_BUZONES_MS;
    return buzones;
  }).catch(error => {
    if (cacheBuzones === entrada) cacheBuzones = undefined;
    throw error;
  });
  cacheBuzones = entrada;
  return entrada.consulta;
};

export const updateDepartamentoById = async (id, deptoData) => {
  try {
    const { data } = await api.put('', deptoData, {
      params: { idDepto: id }
    });
    return data;
  } catch (error) {
    console.error('Error al actualizar el departamento:', error);
    throw error;
  }
};

export const updateJefeDeptoById = async (id, nuevoRut) => {
  try {
    const { data } = await api.put(`/${id}?rut=${nuevoRut}`);
    cacheBuzones = undefined;
    return data;
  } catch (error) {
    console.error('Error al actualizar el jefe del departamento:', error);
    throw error;
  }
};

export const updateNombreDeptoById = async (id, nuevoNombre) => {
  try {
    const { data } = await api.put(`/${id}/nombre?nombre=${nuevoNombre}`);
    cacheBuzones = undefined;
    return data;
  } catch (error) {
    console.error('Error al actualizar el nombre del departamento:', error);
    throw error;
  }
};

export const createDepartamento = async (deptoData) => {
  try {
    const { data } = await api.post('', deptoData);
    return data;
  } catch (error) {
    console.error('Error al crear el departamento:', error);
    throw error;
  }
};

export const getDepartamentosExterno = async () => {
  try {
    const { data } = await api.get(`/list-externo`);
    return data;
  } catch (error) {
    console.error('Error al obtener los departamentos externos:', error);
    throw error;
  }
};

export const updateCodigoExterno = async (id, codigoExterno) => {
  try {
    const { data } = await api.put(`/${id}/codex`, null, {
      params: { codEx: codigoExterno }, withCredentials: true, headers: { 'X-Departamento-Admin': '1' }
    });
    return data;
  } catch (error) {
    console.error('Error al actualizar el código externo:', error);
    throw error;
  }
};

export const deleteCodigoExternoByIdDepto = async (id) => {
  try {
    const { data } = await api.delete(`/${id}/codex`, {
      withCredentials: true, headers: { 'X-Departamento-Admin': '1' }
    });
    return data;
  } catch (error) {
    console.error('Error al eliminar el código externo:', error);
    throw error;
  }
};

export const agregarDepartamento = async (deptoData) => {
  try {
    const { data } = await api.post('/add', deptoData);
    return data;
  } catch (error) {
    console.error('Error al agregar el departamento:', error);
    throw error;
  }
};
