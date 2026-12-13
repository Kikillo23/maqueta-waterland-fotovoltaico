import { X, DoorOpen, Zap, BatteryCharging } from "lucide-react";

export default function ZoneDetailCard({ zoneId, phase, gridOutage, onClose, onInspectTechRoom }) {
  if (!zoneId) return null;
  const isNode1 = zoneId === "node1";

  const panels = isNode1 ? phase.panelsNode1 : phase.panelsNode2;
  const batteries = isNode1 ? phase.batteriesNode1 : phase.batteriesNode2;
  const mppts = isNode1 ? phase.mpptNode1 : phase.mpptNode2;

  const title = isNode1 ? "Cava «Petit»" : "Cuarto de Datos / Telecom";
  const subtitle = isNode1
    ? "Gabinete IP65 al lado derecho · Galpón de Cavas"
    : "Gabinete IP65 independiente · Edificio Principal";

  const equipment = isNode1
    ? [
        `${panels} × Panel Solar 620 W N-Type (108 V DC)`,
        `${mppts} × Controlador MPPT 100 A / 150 V`,
        `${batteries} × Batería Rack LiFePO₄ 48 V / 200 Ah`,
        "1 × Inversor Híbrido SPI (48 V → 220 V)",
        "1 × Soft Starter monofásico 220 V",
      ]
    : [
        `${panels} × Panel Solar 620 W N-Type (108 V DC)`,
        `${mppts} × Controlador MPPT 100 A / 150 V`,
        `${batteries} × Batería Rack LiFePO₄ 48 V / 200 Ah`,
        "1 × Inversor Híbrido SPI 12 kW (48 V → 110/220 V)",
      ];

  const backedLoads = isNode1
    ? [{ name: "Cava Cuarto «Petit» (13 A)", voltage: "220 V AC" }]
    : [
        { name: "Servidores, Internet y Red", voltage: "110 V AC" },
        { name: "Cámaras CCTV y DVR", voltage: "110 V AC" },
        { name: "Iluminación LED", voltage: "110 V AC" },
        ...(phase.ac24kActive
          ? [{ name: "Aire Acondicionado 24.000 BTU", voltage: "220 V AC" }]
          : [{ name: "A/A 24.000 BTU (apagado en modo 1B)", voltage: "—", muted: true }]),
      ];

  return (
    <section className="zone-card" aria-label={`Detalle ${title}`}>
      <div className="zone-card__head">
        <div>
          <span className="swing-badge">
            {isNode1 ? "Nodo 1" : "Nodo 2"} · Swing Energy · 6 h
          </span>
          <h3 className="zone-card__title">{title}</h3>
          <p className="zone-card__role">{subtitle}</p>
        </div>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Cerrar tarjeta">
          <X size={16} />
        </button>
      </div>

      <div className="zone-card__block">
        <span className="zone-card__sub">
          <BatteryCharging size={13} /> Equipos en este cuarto / gabinete
        </span>
        <ul className="equip-list">
          {equipment.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>

      <div className="zone-card__block">
        <span className="zone-card__sub">
          <Zap size={13} /> Equipos que respalda ({gridOutage ? "Respaldo 48 V" : "6 horas"})
        </span>
        <ul className="zone-loads">
          {backedLoads.map((l) => (
            <li key={l.name} className={l.muted ? "zone-loads__muted" : ""}>
              <span>{l.name}</span>
              <span className={`voltage-badge ${l.muted ? "voltage-badge--off" : ""}`}>{l.voltage}</span>
            </li>
          ))}
        </ul>
      </div>

      <button type="button" className="primary-btn" onClick={() => onInspectTechRoom(isNode1 ? "node1" : "node2")}>
        <DoorOpen size={15} />
        <span>{isNode1 ? "Ver Gabinete Nodo 1" : "Ver Gabinete Nodo 2"}</span>
      </button>
    </section>
  );
}
