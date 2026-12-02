import axios from 'axios';
import { BASE_URL } from './url.js';

const api = axios.create({
    baseURL: `${BASE_URL}/solicitudes/solicitudes`,
});

export const saveSolicitud = async (solicitud, rutGestor = null) => {
    try {
        const { data } = await api.post(rutGestor ? '/crear-tercero' : '/crear', solicitud, {
            params: rutGestor ? { rutGestor } : undefined
        });
        return data;
    } catch (error) {
        console.error('Error al guardar solicitud:', error);
        throw error;
    }
};

export const getSolicitudByFechaInicioAndTipo = async (rut, fechaInicio, tipo) => {
    try {
        const { data } = await api.get('/existe', {
            params: { rut, fechaInicio, tipo }
        });
        return data;
    } catch (error) {
        console.error('Error al obtener la solicitud:', error);
        throw error;
    }
};

export const getSolicitudById = async (id) => {
    try {
        const { data } = await api.get('by-id', {
            params: { id }
        });
        return data;
    } catch (error) {
        console.error('Error al obtener la solicitud:', error);
        throw error;
    }
};

export const updateSolicitud = async (idSolicitud, solicitudData) => {
    try {
        const { data } = await api.put(`${idSolicitud}`, solicitudData);
        return data;
    } catch (error) {
        console.error('Error al actualizar la solicitud:', error);
        throw error;
    }
};

export const repairUrl = async (id) => {
    try {
        const { data } = await api.post(`/repair-url/${id}`);
        return data;
    } catch (error) {
        console.error('Error al reparar la URL de la solicitud:', error);
        throw error;
    }
};

export const anularSolicitudDirecta = async (idSolicitud, motivo, rutAprobador) => {
    try {
        const { data } = await api.post('/anular-directo', null, {
            params: { idSolicitud, motivo, rutAprobador }
        });
        return data;
    } catch (error) {
        console.error('Error al anular directamente la solicitud:', error);
        throw error;
    }
};

// Consulta institucional del visor, sin restricciones de jerarquía de terceros.
export const getSolicitudesVisorPorRut = async (rut, page = 0) => {
    const { data } = await api.get('/rut', { params: { rut, page, size: 10 } });
    return data;
};

export const getCambioDestino = async (solicitudId, signal) => {
    const { data } = await axios.get(`${BASE_URL}/solicitudes/${solicitudId}/cambio-destino`, {
        signal,
        withCredentials: true,
    });
    return data;
};

export const cambiarDestino = async (solicitudId, peticion) => {
    await axios.post(`${BASE_URL}/solicitudes/${solicitudId}/cambio-destino`, peticion, {
        withCredentials: true,
        headers: { 'X-Cambio-Destino': '1' },
    });
};
