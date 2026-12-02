import axios from 'axios';
import { BASE_URL } from './url.js';

const api = axios.create({
    baseURL: `${BASE_URL}/solicitudes/derivacion`

});


export const getInboxSolicitudesByDepto = async (codDepto, pageNumber, rut, filtros = {}, signal) => {
    const { noLeidas, anio, subrogado, nombreSolicitante, rutSolicitante, fechaInicio, fechaFin } = filtros;
    const params = new URLSearchParams();
    params.append('rut', rut);
    if (typeof subrogado === 'boolean') params.append('subrogado', String(subrogado));

    if (noLeidas) {
        params.append('noLeidas', 'true');
    }

    if (anio) {
        params.append('anio', anio);
    }

    if (nombreSolicitante?.trim()) params.append('nombreSolicitante', nombreSolicitante.trim());
    if (rutSolicitante) params.append('rutSolicitante', rutSolicitante);
    if (fechaInicio) params.append('fechaInicio', fechaInicio);
    if (fechaFin) params.append('fechaTermino', fechaFin);

    const url = `departamento/${codDepto}/page/${pageNumber}`;

    const { data } = await api.get(url, { params, signal });
    return data;
};


export const getSolicitudesNoLeidas = async (codDepto) => {
    try {
        const { data } = await api.get(`no-leidas/${codDepto}`);
        return data;
    } catch (error) {
        console.error('Error al obtener funcionario:', error);
        throw error;
    }
};

export const marcarSolicitudComoLeida = async (id) => {
    try {
        const { data } = await api.put(`marcar-leida/${id}`);
        return data;
    } catch (error) {
        console.error('Error al obtener funcionario:', error);
        throw error;
    }
};