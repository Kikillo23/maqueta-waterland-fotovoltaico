import { useState } from "react";
import { X, Zap, Images, BatteryCharging, Cpu } from "lucide-react";
import { PHASES } from "../data/waterlandData";

const TABS = [
  { id: "cuartos", label: "Cuartos y voltajes", icon: Zap },
  { id: "referencia", label: "Fotos de campo", icon: Images },
];

const SWING_SPECS = [
  {
    name: "Panel Solar Monocristalino N-Type 620 W",
    spec: "620 W · 132 celdas (6 × 22) · 2,38 × 1,13 m · Arreglo en pares 2S (108 V DC)",
  },
  {
    name: "Batería de Litio Rack LiFePO₄ 48 V / 200 Ah",
    spec: "48 V DC · 200 Ah (9,6 kWh c/u) · Montaje rack con breaker frontal y BMS",
  },
  {
    name: "Inversor Híbrido SPI Series (12 kW / 5 kW)",
    spec: "Entrada 48 V DC · Salida onda pura 110 V / 220 V AC · Cambio automático",
  },
  {
    name: "Controlador Solar MPPT 100 A",
    spec: "Carga máx. 100 A · Entrada FV hasta 150 V DC · Regulación automática 48 V",
  },
];

export default function EngineeringDrawer({ open, onClose, activePhaseId }) {
  const [tab, setTab] = useState("cuartos");

  if (!open) return null;

  const phase = PHASES[activePhaseId] || PHASES["1A"];
  const totalPanels = phase.panelsNode1 + phase.panelsNode2;
  const totalBat = phase.batteriesNode1 + phase.batteriesNode2;
  const totalMppt = phase.mpptNode1 + phase.mpptNode2;

  return (
    <aside className="drawer" aria-label="Resumen por cuarto y equipos Swing Energy">
      <div className="drawer__header">
        <div>
          <span className="swing-badge">Catálogo Swing Energy · Autonomía 6 h</span>
          <h2 className="drawer__title">Respaldo Solar por Cuarto</h2>
          <p className="drawer__subtitle">
            Parque Waterland Mundo Marino · {phase.ac24kActive ? "Opción 1A (Con A/A)" : "Opción 1B (Sin A/A)"}
          </p>
        </div>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Cerrar resumen">
          <X size={18} />
        </button>
      </div>

      <nav className="drawer__tabs" role="tablist">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            className={`drawer__tab ${tab === id ? "drawer__tab--active" : ""}`}
            onClick={() => setTab(id)}
          >
            <Icon size={14} />
            <span>{label}</span>
          </button>
        ))}
      </nav>

      <div className="drawer__body">
        {tab === "cuartos" && (
          <div className="drawer__section">
            <div className="kpi-grid">
              <div className="kpi-box">
                <span className="kpi-box__label">Paneles 620 W</span>
                <strong className="kpi-box__val">{totalPanels} unidades</strong>
              </div>
              <div className="kpi-box">
                <span className="kpi-box__label">Baterías 48 V / 200 Ah</span>
                <strong className="kpi-box__val">{totalBat} unidades</strong>
              </div>
              <div className="kpi-box">
                <span className="kpi-box__label">MPPT 100 A / 150 V</span>
                <strong className="kpi-box__val">{totalMppt} unidades</strong>
              </div>
              <div className="kpi-box">
                <span className="kpi-box__label">Inversores SPI</span>
                <strong className="kpi-box__val">2 unidades</strong>
              </div>
            </div>

            {/* NODO 1: CAVA PETIT */}
            <div className="room-card">
              <div className="room-card__head">
                <div>
                  <span className="room-card__tag">Nodo 1 · Galpón de Cavas</span>
                  <h3>Cava «Petit» y Gabinete Lateral</h3>
                </div>
                <span className="voltage-badge">220 V AC</span>
              </div>

              <div className="room-card__group">
                <span className="zone-card__sub">
                  <BatteryCharging size={13} /> Qué hay en el cuarto / gabinete
                </span>
                <ul className="equip-list">
                  <li>{phase.panelsNode1} × Panel Solar Swing Energy 620 W (108 V DC)</li>
                  <li>{phase.mpptNode1} × Controlador MPPT 100 A / 150 V</li>
                  <li>{phase.batteriesNode1} × Batería Rack LiFePO₄ 48 V / 200 Ah</li>
                  <li>1 × Inversor Híbrido SPI (48 V DC → 220 V AC)</li>
                  <li>1 × Soft Starter monofásico 220 V</li>
                </ul>
              </div>

              <div className="room-card__group">
                <span className="zone-card__sub">
                  <Zap size={13} /> Equipos que respalda (6 h)
                </span>
                <ul className="zone-loads">
                  <li>
                    <span>Cava Cuarto «Petit» (13 A)</span>
                    <span className="voltage-badge">220 V AC</span>
                  </li>
                </ul>
              </div>
            </div>

            {/* NODO 2: CUARTO DE DATOS / TELECOM */}
            <div className="room-card">
              <div className="room-card__head">
                <div>
                  <span className="room-card__tag">Nodo 2 · Edificio Principal SO</span>
                  <h3>Cuarto de Datos / Telecom</h3>
                </div>
                <span className="voltage-badge">{phase.ac24kActive ? "110 / 220 V" : "110 V AC"}</span>
              </div>

              <div className="room-card__group">
                <span className="zone-card__sub">
                  <BatteryCharging size={13} /> Qué hay en el cuarto / gabinete
                </span>
                <ul className="equip-list">
                  <li>{phase.panelsNode2} × Panel Solar Swing Energy 620 W (108 V DC)</li>
                  <li>{phase.mpptNode2} × Controlador MPPT 100 A / 150 V</li>
                  <li>{phase.batteriesNode2} × Batería Rack LiFePO₄ 48 V / 200 Ah</li>
                  <li>1 × Inversor Híbrido SPI 12 kW (48 V DC → 110/220 V AC)</li>
                </ul>
              </div>

              <div className="room-card__group">
                <span className="zone-card__sub">
                  <Zap size={13} /> Equipos que respalda (6 h)
                </span>
                <ul className="zone-loads">
                  <li>
                    <span>Servidores, Fibra e Internet</span>
                    <span className="voltage-badge">110 V AC</span>
                  </li>
                  <li>
                    <span>Cámaras CCTV y DVR</span>
                    <span className="voltage-badge">110 V AC</span>
                  </li>
                  <li>
                    <span>Iluminación LED de sala</span>
                    <span className="voltage-badge">110 V AC</span>
                  </li>
                  <li className={!phase.ac24kActive ? "zone-loads__muted" : ""}>
                    <span>Aire Acondicionado 24.000 BTU</span>
                    <span className={`voltage-badge ${!phase.ac24kActive ? "voltage-badge--off" : ""}`}>
                      {phase.ac24kActive ? "220 V AC" : "Sin respaldo (1B)"}
                    </span>
                  </li>
                </ul>
              </div>
            </div>

            {/* CARACTERÍSTICAS DE EQUIPOS SWING ENERGY */}
            <h3 className="section-heading">
              <Cpu size={14} /> Características · Equipos Swing Energy
            </h3>
            <div className="marine-list">
              {SWING_SPECS.map((eq) => (
                <div key={eq.name} className="marine-card">
                  <h4>{eq.name}</h4>
                  <p>{eq.spec}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "referencia" && (
          <div className="drawer__section">
            <h3 className="section-heading">Ubicación en el parque</h3>
            <figure className="ref-figure">
              <img
                src="/reference/mapa-ubicacion-exacta.jpg"
                alt="Ubicación Cava Petit, Cuarto de Datos y Gabinetes IP65"
              />
              <figcaption>
                Derecha: Cava «Petit» y Gabinete Nodo 1 · Izquierda: Cuarto de Datos y Gabinete Nodo 2
              </figcaption>
            </figure>

            <h3 className="section-heading">Nodo 1 — Galpón de Cavas</h3>
            <div className="ref-grid">
              <figure className="ref-figure">
                <img src="/field/cava-petit-real.jpg" alt="Cava Pettite" />
                <figcaption>Cava «Petit» (220 V / 13 A)</figcaption>
              </figure>
              <figure className="ref-figure">
                <img src="/field/tablero-petit-real.jpg" alt="Tablero Cava Petit" />
                <figcaption>Tablero de control Cava «Petit»</figcaption>
              </figure>
            </div>

            <h3 className="section-heading">Nodo 2 — Cuarto de Datos / Telecom</h3>
            <div className="ref-grid">
              <figure className="ref-figure">
                <img src="/field/telecom-rack-real.jpg" alt="Rack Telecom" />
                <figcaption>Rack de servidores y red (110 V)</figcaption>
              </figure>
              <figure className="ref-figure">
                <img src="/field/telecom-cctv-fuentes.jpg" alt="Fuentes CCTV" />
                <figcaption>Fuentes CCTV (110 V)</figcaption>
              </figure>
              <figure className="ref-figure">
                <img src="/field/telecom-ac-24k.jpg" alt="Aire acondicionado 24.000 BTU" />
                <figcaption>A/A 24.000 BTU (220 V)</figcaption>
              </figure>
              <figure className="ref-figure">
                <img src="/field/telecom-ups-real.jpg" alt="UPS Tripp-Lite" />
                <figcaption>UPS y tablero de sala</figcaption>
              </figure>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
