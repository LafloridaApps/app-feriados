import { useCallback, useContext, useEffect, useState } from 'react';
import { UsuarioContext } from '../context/UsuarioContext';
import { getInboxSolicitudesByDepto } from '../services/inboxSolicitudes';
import { useAccionesSolicitud } from './useAccionesSolicitud';
import { useSolicitudesNoLeidas } from './useSolicitudesNoLeidas';

const tieneFiltrosActivos = (filtros) => {
    return Object.values(filtros).some(v => v !== undefined && v !== null && v !== '');
};

export const useInboxSolicitudes = (codDepto, subrogado) => {
    const funcionario = useContext(UsuarioContext);
    const [solicitudes, setSolicitudes] = useState([]);
    const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
    const [filtroAplicado, setFiltroAplicado] = useState({});
    const [rutFuncionario, setRutFuncionario] = useState('');
    const [currentPage, setCurrentPage] = useState(0);
    const [totalPages, setTotalPages] = useState(null);
    const [totalElements, setTotalElements] = useState(null);
    const [errorBandeja, setErrorBandeja] = useState('');
    const [revision, setRevision] = useState(0);
    const modoBusqueda = tieneFiltrosActivos(filtroAplicado);

    const [noLeidas, setNoLeidas] = useState(false);
    const [detalleAbiertoId, setDetalleAbiertoId] = useState(null);
    const anioActual = new Date().getFullYear();
    const [anioFiltro, setAnioFiltro] = useState(anioActual.toString());
    const [aniosDisponibles, setAniosDisponibles] = useState(() => {
        const years = [];
        for (let y = 2024; y <= anioActual; y++) years.push(y.toString());
        return years;
    });

    const { refetch } = useSolicitudesNoLeidas();

    const handleVerDetalleClick = (idSolicitud) => {
        setDetalleAbiertoId(detalleAbiertoId === idSolicitud ? null : idSolicitud);
    };

    useEffect(() => {
        const handleResize = () => {
            setIsMobile(window.innerWidth < 768);
        };
        window.addEventListener('resize', handleResize);
        return () => {
            window.removeEventListener('resize', handleResize);
        };
    }, []);

    const fetchPermisos = useCallback(async (signal) => {
        if (!codDepto || !funcionario?.rut) return;

        setErrorBandeja('');
        try {
            const response = await getInboxSolicitudesByDepto(codDepto, currentPage, funcionario.rut, {
                ...filtroAplicado,
                noLeidas,
                subrogado,
                anio: anioFiltro,
            }, signal);
            if (signal?.aborted) return;

            const filas = response.solicitudes || [];
            setTotalElements(response.totalElements);
            setTotalPages(response.totalPages);
            setSolicitudes(filas);

            const anios = filas.filter(s => s.fechaSolicitud)
                .map(s => new Date(s.fechaSolicitud).getFullYear())
                .filter(Number.isFinite).map(String);
            if (anios.length > 0) {
                setAniosDisponibles(prev => [...new Set([...prev, ...anios])].sort((a, b) => b - a));
            }
        } catch (error) {
            if (signal?.aborted) return;
            setSolicitudes([]);
            setTotalPages(0);
            setTotalElements(0);
            setErrorBandeja(error.response?.data?.message || 'No se pudo cargar la bandeja.');
        }
    }, [codDepto, subrogado, currentPage, funcionario, noLeidas, anioFiltro, filtroAplicado]);

    const handleActualizarSolicitud = () => {
        setRevision(actual => actual + 1);
        refetch();
    };

    const { handlerEntrada, handlerVisar, handlerAprobar } = useAccionesSolicitud(rutFuncionario, handleActualizarSolicitud, refetch);

    useEffect(() => {
        if (funcionario) {
            setRutFuncionario(funcionario.rut);
        }
    }, [funcionario]);

    useEffect(() => {
        const abortador = new AbortController();
        void fetchPermisos(abortador.signal);
        return () => abortador.abort();
    }, [fetchPermisos, revision]);

    const handleFiltrarSolicitudes = (filtros) => {
        setFiltroAplicado({ ...filtros, nombreSolicitante: filtros.nombreSolicitante?.trim() });
        setCurrentPage(0);
    };

    const handlePageChange = (newPage) => {
        setCurrentPage(newPage);
    };

    return {
        solicitudes,
        isMobile,
        filtroAplicado,
        rutFuncionario,
        currentPage,
        totalPages,
        totalElements,
        detalleAbiertoId,
        handleVerDetalleClick,
        fetchPermisos,
        handleActualizarSolicitud,
        handleFiltrarSolicitudes,
        handlePageChange,
        sortedItems: solicitudes,
        errorBandeja,
        handlerEntrada,
        handlerVisar,
        handlerAprobar,
        noLeidas,
        setNoLeidas,
        anioFiltro,
        setAnioFiltro,
        aniosDisponibles,
        modoBusqueda,
    };
};