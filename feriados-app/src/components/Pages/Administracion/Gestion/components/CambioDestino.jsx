import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { cambiarDestino, getCambioDestino } from '../../../../../services/solicitudService';

export default function CambioDestino({ solicitudId, derivaciones, recargar }) {
    const [opciones, setOpciones] = useState(null);
    const [destino, setDestino] = useState('');
    const [confirmado, setConfirmado] = useState(false);
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState('');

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
            } else {
                setError('No se pudo cambiar el destino de la derivación.');
            }
        } finally {
            setGuardando(false);
        }
    };

    const nombre = (id) => derivaciones?.find((d) => d.id === id)?.nombreDepartamento || `Derivación #${id}`;
    const recepcionada = opciones?.recepcionId != null;
    return (
        <>
            {error && <p role="alert" className="alert alert-danger mt-3">{error}</p>}
            {opciones?.destinos.length > 0 && (
                <form className="border rounded p-3 mt-3" onSubmit={guardar}>
                    <h5>Cambiar destino de derivación</h5>
                    <label htmlFor="nuevo-destino" className="form-label">Departamento superior</label>
                    <select id="nuevo-destino" className="form-select" required disabled={guardando}
                        value={destino} onChange={(event) => {
                            setDestino(event.target.value);
                            setConfirmado(false);
                        }}>
                        <option value="">Seleccione un departamento</option>
                        {opciones.destinos.map((d) => <option key={d.id} value={d.id}>{d.nombre}</option>)}
                    </select>
                    {recepcionada && (
                        <label className="d-flex gap-2 mt-3">
                            <input type="checkbox" required disabled={guardando} checked={confirmado}
                                onChange={(event) => setConfirmado(event.target.checked)} />
                            Quitar la recepción actual y dejar pendiente de recepción en el nuevo destino.
                        </label>
                    )}
                    <button className="btn btn-primary mt-3" type="submit"
                        disabled={guardando || !destino || (recepcionada && !confirmado)}>
                        {guardando ? 'Guardando…' : 'Cambiar destino'}
                    </button>
                </form>
            )}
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
    recargar: PropTypes.func.isRequired,
};
