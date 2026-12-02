import { useContext, useState, useMemo, useEffect } from 'react';
import FiltrosSolicitudes from './FiltroSolicitudes';
import InboxHeader from './InboxHeader';
import InboxTable from './InboxTable';
import InboxMobileList from './InboxMobileList';
import AnalisisCobertura from './AnalisisCobertura';
import InboxPagination from './InboxPagination';
import InformesTab from './InformesTab';
import { useInboxSolicitudes } from '../../../hooks/useInboxSolicitudes';
import { useTraslapes } from '../../../hooks/useTraslapes';
import { UsuarioContext } from '../../../context/UsuarioContext';
import { DepartamentoContext } from '../../../context/DepartamentoContext';
import { flattenTree, getBuzonesJefatura } from '../../../services/departamentosService';
import { getBuzonesSubrogados } from '../../../services/subroganciaService';
import './Inbox.css';

const BandejaSolicitudes = ({ codDepto, subrogado }) => {
    const [activeTab, setActiveTab] = useState('inbox');
    const {
        isMobile,
        rutFuncionario,
        currentPage,
        totalPages,
        totalElements,
        detalleAbiertoId,
        handleVerDetalleClick,
        handleActualizarSolicitud,
        handleFiltrarSolicitudes,
        handlePageChange,
        sortedItems,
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
    } = useInboxSolicitudes(codDepto, subrogado);

    const itemsToDisplay = useMemo(() => {
        if (!noLeidas) return sortedItems;
        return sortedItems.filter(solicitud => {
            const derivacionActiva = solicitud.derivaciones?.[0];
            const estado = (solicitud.estadoSolicitud || '').trim().toUpperCase();
            return derivacionActiva?.recepcionada === false && estado !== 'ANULADA' && estado !== 'RECHAZADA';
        });
    }, [sortedItems, noLeidas]);

    const traslapes = useTraslapes(sortedItems);

    const handleAnioChange = (e) => {
        setAnioFiltro(e.target.value);
        handlePageChange(0);
    };

    useEffect(() => {
        setActiveTab(prev => isMobile ? 'inbox' : prev);
    }, [isMobile]);

    return (
        <div className="container-fluid">
            <FiltrosSolicitudes onFiltrar={handleFiltrarSolicitudes} />
            <div className="d-flex justify-content-end mb-2">
                <div className="d-flex align-items-center gap-2">
                    <label htmlFor="anioSelect" className="form-label mb-0 text-muted small fw-semibold">
                        <i className="bi bi-calendar-date me-1"></i>Año
                    </label>
                    <select
                        id="anioSelect"
                        className="form-select form-select-sm"
                        style={{ width: '100px' }}
                        value={anioFiltro}
                        onChange={handleAnioChange}
                    >
                        {aniosDisponibles.map(year => (
                            <option key={year} value={year}>{year}</option>
                        ))}
                    </select>
                </div>
            </div>
            {errorBandeja && <p role="alert" className="alert alert-danger">{errorBandeja}</p>}
            <div className="row">
                <div className="col-md-12">
                    <div className="card shadow-sm">
                        <InboxHeader
                            noLeidas={noLeidas}
                            setNoLeidas={(activo) => {
                                setNoLeidas(activo);
                                handlePageChange(0);
                            }}
                            activeTab={activeTab}
                            setActiveTab={setActiveTab}
                            traslapesCount={traslapes.length}
                            isMobile={isMobile}
                            modoBusqueda={modoBusqueda}
                        />
                        <div className="card-body p-0">
                            {(activeTab === 'inbox' || isMobile) && (
                                <>
                                    <InboxTable
                                        itemsToDisplay={itemsToDisplay}
                                        rutFuncionario={rutFuncionario}
                                        handleActualizarSolicitud={handleActualizarSolicitud}
                                        handlerEntrada={handlerEntrada}
                                        handlerVisar={handlerVisar}
                                        handlerAprobar={handlerAprobar}
                                        detalleAbiertoId={detalleAbiertoId}
                                        handleVerDetalleClick={handleVerDetalleClick}
                                    />
                                    {isMobile && (
                                        <InboxMobileList
                                            itemsToDisplay={itemsToDisplay}
                                            detalleAbiertoId={detalleAbiertoId}
                                            handlerEntrada={handlerEntrada}
                                            handlerVisar={handlerVisar}
                                            handlerAprobar={handlerAprobar}
                                            rutFuncionario={rutFuncionario}
                                            handleActualizarSolicitud={handleActualizarSolicitud}
                                            handleVerDetalleClick={handleVerDetalleClick}
                                        />
                                    )}
                                </>
                            )}
                            {!isMobile && activeTab === 'traslapes' && (
                                <AnalisisCobertura traslapes={traslapes} />
                            )}
                            {!isMobile && activeTab === 'informes' && (
                                <div className="p-4 bg-white" style={{ minHeight: '400px' }}>
                                    <InformesTab codDeptoUsuario={codDepto} />
                                </div>
                            )}
                        </div>
                        {(activeTab === 'inbox' || isMobile) && (
                            <InboxPagination
                                currentPage={currentPage}
                                totalPages={totalPages}
                                totalElements={totalElements}
                                itemsToDisplay={itemsToDisplay}
                                handlePageChange={handlePageChange}
                                isMobile={isMobile}
                            />
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

const fechaSantiago = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Santiago' });

const SelectorBuzon = ({ rut, codDepto }) => {
    const { departamentos } = useContext(DepartamentoContext);
    const [buzones, setBuzones] = useState([]);
    const [subrogados, setSubrogados] = useState([]);
    const [hoy, setHoy] = useState(() => fechaSantiago.format(new Date()));
    const [buzonSeleccionado, setBuzonSeleccionado] = useState('');
    const [estadoBuzones, setEstadoBuzones] = useState('cargando');
    const [intento, setIntento] = useState(0);

    useEffect(() => {
        if (!rut) return;
        let vigente = true;
        let solicitando = false;
        const actualizarSubrogados = async () => {
            setHoy(fechaSantiago.format(new Date()));
            if (solicitando) return;
            solicitando = true;
            try {
                const activos = await getBuzonesSubrogados(rut);
                if (vigente) setSubrogados(activos);
            } finally {
                solicitando = false;
            }
        };
        Promise.all([getBuzonesJefatura(rut), actualizarSubrogados()]).then(([asignados]) => {
            if (!vigente) return;
            setBuzones(asignados);
            setEstadoBuzones('listo');
        }).catch(() => {
            if (vigente) setEstadoBuzones('error');
        });
        const refrescar = () => { void actualizarSubrogados().catch(() => {}); };
        const intervalo = window.setInterval(refrescar, 60_000);
        window.addEventListener('focus', refrescar);
        return () => {
            vigente = false;
            window.clearInterval(intervalo);
            window.removeEventListener('focus', refrescar);
        };
    }, [rut, intento]);

    const buzonesListos = estadoBuzones === 'listo';
    const nombres = useMemo(() => new Map(flattenTree(departamentos ?? [])
        .map(depto => [String(depto.id), depto.nombre])), [departamentos]);
    const propiosFallback = codDepto ? [{ id: codDepto, nombre: nombres.get(String(codDepto)) }] : [];
    const propios = buzones.length ? buzones : propiosFallback;
    const opciones = [...propios, ...subrogados
        .filter(depto => depto.fechaHasta >= hoy && !propios.some(propio => String(propio.id) === String(depto.id)))
        .map(depto => ({ ...depto, nombre: nombres.get(String(depto.id)) }))];
    const activo = opciones.find(depto => String(depto.id) === buzonSeleccionado)
        ?? propios.find(depto => String(depto.id) === String(codDepto)) ?? opciones[0];
    const buzonActivo = activo && String(activo.id);

    return (
        <div className="mt-4">
            {estadoBuzones === 'cargando' && (
                <output className="container-fluid d-flex align-items-center gap-2 py-3 text-muted">
                    <span className="spinner-border spinner-border-sm" aria-hidden="true" />
                    <span>Cargando buzones disponibles…</span>
                </output>
            )}
            {estadoBuzones === 'error' && (
                <output className="container-fluid mb-2 small">
                    No se pudieron consultar los buzones.{' '}
                    <button type="button" className="btn btn-link btn-sm" onClick={() => {
                        setEstadoBuzones('cargando');
                        setIntento(actual => actual + 1);
                    }}>Reintentar</button>
                </output>
            )}
            {buzonesListos && buzonActivo && (
                <div className="container-fluid mb-3">
                    <section className="buzon-panel" aria-label="Buzón de departamento">
                        <output className="buzon-actual">
                            <span className="buzon-actual-icono" aria-hidden="true">
                                <i className="bi bi-inbox-fill" />
                            </span>
                            <span className="d-flex flex-column">
                                <span className="d-block buzon-actual-etiqueta">Buzón actual</span>
                                <span className="d-block buzon-actual-nombre">{activo.nombre ?? `Departamento ${buzonActivo}`}</span>
                                {activo.fechaHasta && (
                                    <span className="d-block buzon-actual-etiqueta">
                                        Subrogancia hasta el {activo.fechaHasta.split('-').reverse().join('/')}
                                    </span>
                                )}
                            </span>
                        </output>
                        {opciones.length > 1 && (
                            <fieldset className="buzon-tabs">
                                <legend className="visually-hidden">Cambiar buzón</legend>
                                {opciones.map(depto => {
                                    const id = String(depto.id);
                                    const activo = id === buzonActivo;
                                    return (
                                        <button key={id} type="button" className="buzon-tab"
                                            aria-pressed={activo}
                                            onClick={() => setBuzonSeleccionado(id)}>
                                            {depto.nombre ?? `Departamento ${id}`}
                                            {depto.fechaHasta && <span className="buzon-subrogado">Subrogancia</span>}
                                        </button>
                                    );
                                })}
                            </fieldset>
                        )}
                    </section>
                </div>
            )}
            {buzonesListos && buzonActivo && (
                <BandejaSolicitudes key={buzonActivo} codDepto={buzonActivo} subrogado={Boolean(activo.fechaHasta)} />
            )}
        </div>
    );
};

const InboxSolicitudes = () => {
    const funcionario = useContext(UsuarioContext);
    return <SelectorBuzon key={funcionario?.rut} rut={funcionario?.rut} codDepto={funcionario?.codDepto} />;
};

export default InboxSolicitudes;
