import { X, DoorOpen, Shield, Cpu, Sun, Zap, BatteryCharging } from "lucide-react";
import { BACKUP_ZONES } from "../data/waterlandData";

export default function ZoneDetailCard({ zoneId, phase, gridOutage, onClose, onInspectTechRoom }) {
  if (!zoneId || !BACKUP_ZONES[zoneId]) return null;
  const zone = BACKUP_ZONES[zoneId];
  const isNode1 = zoneId === "node1";
  const panels = isNode1 ? phase.panelsNode1 : phase.panelsNode2;
  const batteries = isNode1 ? phase.batteriesNode1 : phase.batteriesNode2;
  const mppts = isNode1 ? phase.mpptNode1 : phase.mpptNode2;
  const zoneKwp = ((panels * phase.panelWatt) / 1000).toFixed(2);
  const grossKwh = (batteries * 9.6).toFixed(1);

  return (
    <section className="zone-card" aria-label={`Detalle ${zone.name}`}>
      <div className="zone-card__head">
        <div>
          <span className="zone-card__tag">
            {zone.code} · {phase.label} · Swing Energy
          </span>
          <h3 className="zone-card__title">{zone.name}</h3>
          <p className="zone-card__role">{zone.role}</p>
        </div>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Cerrar tarjeta de nodo">
          <X size={16} />
        </button>
      </div>

      <div className="zone-card__metrics">
        <div>
          <Sun size={14} />
          <span>
            <strong>{panels}×620 Wp</strong> ({zoneKwp} kWp)
          </span>
        </div>
        <div>
          <BatteryCharging size={14} />
          <span>
            <strong>{batteries} bat.</strong> ({grossKwh} kWh)
          </span>
        </div>
      </div>

      <div className="zone-card__block">
        <span className="zone-card__sub">
          <Zap size={13} /> Strings y MPPT ({mppts} × 100 A / 150 V)
        </span>
        <p>{zone.stringSpec}</p>
        <p className="muted">{zone.storageSpec}</p>
      </div>

      <div className="zone-card__block">
        <span className="zone-card__sub">Techo Acerolit y montaje coplanar</span>
        <p>{zone.roofType}</p>
        <p className="muted">{zone.tilt}</p>
      </div>

      <div className="zone-card__block">
        <span className="zone-card__sub">
          <Cpu size={13} /> Cargas respaldadas (6 h · {gridOutage ? "Off-Grid" : "Híbrido"})
        </span>
        <ul className="zone-loads">
          {zone.loads.map((l) => (
            <li key={l.name}>
              <span>{l.name}</span>
              <strong>{l.power}</strong>
            </li>
          ))}
        </ul>
      </div>

      <div className="zone-card__block">
        <span className="zone-card__sub">
          <Shield size={13} /> Protecciones C5-M / CX y Fauna
        </span>
        <p>{zone.protection}</p>
      </div>

      <button type="button" className="primary-btn" onClick={() => onInspectTechRoom(isNode1 ? "node1" : "node2")}>
        <DoorOpen size={15} />
        <span>{isNode1 ? "Abrir Gabinete IP65 · Nodo 1" : "Abrir Gabinete IP65 · Nodo 2"}</span>
      </button>
    </section>
  );
}
