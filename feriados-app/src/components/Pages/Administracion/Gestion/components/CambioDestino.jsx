import { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import TrazabilidadCard from './TrazabilidadCard';
import { cambiarDestino, getCambioDestino } from '../../../../../services/solicitudService';

export default function CambioDestino({ solicitudId, derivaciones, cantidadDias, recargar }) {
    const [opciones, setOpciones] = useState(null);
    const [destino, setDestino] = useState('');
    const [confirmado, setConfirmado] = useState(false);
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState('');
    const [editorAbierto, setEditorAbierto] = useState(false);
    const primerDestino = useRef(null);
    const activador = useRef(null);

    useEffect(() => {
        if (editorAbierto) primerDestino.current?.focus();
    }, [editorAbierto]);

    useEffect(() => {
        const abortador = new AbortController();
        getCambioDestino(solicitudId, abortador.signal)
            .then(setOpciones)
            .catch((fallo) => {
                if (!abortador.signal.aborted && ![401, 403].includes(fallo.response?.status)) {
                    setError('No se pudieron consultar los destinos de la derivación.');
                }
            });
        return () => abortador.abort();
    }, [solicitudId]);

    const abrirEditor = (event) => {
        if (guardando) return;
        activador.current = event.currentTarget;
        if (editorAbierto) {
            cerrarEditor();
        } else {
            setEditorAbierto(true);
        }
    };

    const cerrarEditor = () => {
        setEditorAbierto(false);
        setDestino('');
        setConfirmado(false);
        setError('');
        activador.current?.focus();
    };

    const guardar = async (event) => {
        event.preventDefault();
        setGuardando(true);
        setError('');
        try {
            await cambiarDestino(solicitudId, {
                derivacionId: opciones.derivacionId,
                destinoId: Number(destino),
                recepcionId: opciones.recepcionId,
            });
            await recargar(solicitudId);
        } catch (fallo) {
            const estado = fallo.response?.status;
            if (estado === 409) {
                setError('La derivación o su recepción cambió. Vuelva a abrir la solicitud.');
                setOpciones(null);
                setEditorAbierto(false);
            } else {
                setError('No se pudo cambiar el destino de la derivación.');
            }
        } finally {
            setGuardando(false);
        }
    };

    const nombre = (id) => derivaciones?.find((d) => d.id === id)?.nombreDepartamento || `Derivación #${id}`;
    const derivacionEditable = opciones?.destinos.length ? opciones.derivacionId : undefined;
    const recepcionada = opciones?.recepcionId != null;
    return (
        <>
            <TrazabilidadCard derivaciones={derivaciones} cantidadDias={cantidadDias}
                derivacionEditable={derivacionEditable} editorAbierto={editorAbierto} abrirEditor={abrirEditor}>
                <div id="editor-destino" hidden={!editorAbierto}>
                    {editorAbierto && derivacionEditable && (
                        <form className="mt-2" onSubmit={guardar}>
                            <fieldset disabled={guardando}>
                                <legend className="small fw-semibold mb-1">Departamentos superiores</legend>
                                {opciones.destinos.map((d, indice) => (
                                    <label className="d-flex align-items-start gap-2 py-1" key={d.id}>
                                        <input className="form-check-input flex-shrink-0" type="radio"
                                            name="destino-derivacion" value={d.id} required
                                            ref={indice === 0 ? primerDestino : undefined}
                                            checked={destino === String(d.id)}
                                            onChange={(event) => {
                                                setDestino(event.target.value);
                                                setConfirmado(false);
                                            }} />
                                        {d.nombre}
                                    </label>
                                ))}
                                {recepcionada && destino && (
                                    <label className="d-flex align-items-start gap-2 mt-2">
                                        <input className="form-check-input flex-shrink-0" type="checkbox" required
                                            checked={confirmado}
                                            onChange={(event) => setConfirmado(event.target.checked)} />
                                        Quitar la recepción actual.
                                    </label>
                                )}
                                <div className="d-flex flex-wrap gap-2 mt-2">
                                    <button className="btn btn-sm btn-primary" type="submit"
                                        disabled={!destino || (recepcionada && !confirmado)}>
                                        Cambiar destino
                                    </button>
                                    <button className="btn btn-sm btn-outline-secondary" type="button"
                                        onClick={cerrarEditor}>Cancelar</button>
                                </div>
                            </fieldset>
                            {guardando && <output className="d-block mt-2">Guardando…</output>}
                            {error && <p role="alert" className="text-danger mt-2 mb-0">{error}</p>}
                        </form>
                    )}
                </div>
            </TrazabilidadCard>
            {error && !editorAbierto && <p role="alert" className="alert alert-danger mt-3">{error}</p>}
            {opciones?.cambios.length > 0 && (
                <section className="mt-3">
                    <h5>Cambios de destino</h5>
                    <ul className="mb-0">
                        {opciones.cambios.map((c) => (
                            <li key={c.nueva}>
                                {nombre(c.anterior)} → {nombre(c.nueva)}
                                {' · '}{new Date(c.fecha).toLocaleString('es-CL')}
                                {' · RUT '}{c.rutOperador}
                            </li>
                        ))}
                    </ul>
                </section>
            )}
        </>
    );
}

CambioDestino.propTypes = {
    solicitudId: PropTypes.oneOfType([PropTypes.number, PropTypes.string]).isRequired,
    derivaciones: PropTypes.array,
    cantidadDias: PropTypes.number,
    recargar: PropTypes.func.isRequired,
};
