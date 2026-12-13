import { useState } from "react";
import {
  X,
  ShieldCheck,
  Zap,
  Table2,
  Images,
  Cpu,
  BatteryCharging,
  Sun,
  Leaf,
  Wrench,
  DollarSign,
} from "lucide-react";
import {
  SITE_INFO,
  PHASES,
  DIRECT_COMPARISON,
  MPPT_STRINGS_TABLE,
  ECONOMIC_SUMMARY,
  CABLING_TABLE,
  MASTER_LOAD_TABLE,
  MARINE_AND_FAUNA_CRITERIA,
  MAINTENANCE_PLAN,
  ECOLOGICAL_IMPACT,
} from "../data/waterlandData";

const TABS = [
  { id: "resumen", label: "Resumen y costos", icon: DollarSign },
  { id: "strings", label: "Strings y BOM", icon: Cpu },
  { id: "cargas", label: "Tabla 108,77 kW", icon: Table2 },
  { id: "marino", label: "Fauna y mant.", icon: ShieldCheck },
  { id: "referencia", label: "Fotos de campo", icon: Images },
];

export default function EngineeringDrawer({ open, onClose, activePhaseId, onSelectPhase }) {
  const [tab, setTab] = useState("resumen");

  if (!open) return null;

  return (
    <aside className="drawer" aria-label="Informe consolidado Swing Energy">
      <div className="drawer__header">
        <div>
          <h2 className="drawer__title">Informe Consolidado · Swing Energy</h2>
          <p className="drawer__subtitle">
            {SITE_INFO.park} · {SITE_INFO.location} · {SITE_INFO.date}
          </p>
        </div>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Cerrar informe técnico">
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
        {tab === "resumen" && (
          <div className="drawer__section">
            <div className="kpi-grid">
              <div className="kpi-box">
                <span className="kpi-box__label">Total consolidado Fase 1A</span>
                <strong className="kpi-box__val">16 × 620 Wp (9,92 kWp)</strong>
              </div>
              <div className="kpi-box">
                <span className="kpi-box__label">Banco LiFePO₄ 48V / 200Ah</span>
                <strong className="kpi-box__val">5 baterías (48,0 kWh)</strong>
              </div>
              <div className="kpi-box">
                <span className="kpi-box__label">Demanda total parque</span>
                <strong className="kpi-box__val">108,77 kW · 2.468,68 kWh/d</strong>
              </div>
              <div className="kpi-box">
                <span className="kpi-box__label">Diseño Margarita</span>
                <strong className="kpi-box__val">5,2 HSP · PR 0,80 · DoD 85%</strong>
              </div>
            </div>

            <h3 className="section-heading">Comparación directa: Nodo 1 vs. Nodo 2 (6 horas)</h3>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Parámetro</th>
                    <th>Nodo 1: Cava «Petit»</th>
                    <th>Nodo 2: Datos / Telecom</th>
                  </tr>
                </thead>
                <tbody>
                  {DIRECT_COMPARISON.map((row) => (
                    <tr key={row.param}>
                      <td>{row.param}</td>
                      <td className="num">{row.node1}</td>
                      <td className="num">{row.node2}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <h3 className="section-heading">Resumen económico — Equipos principales Swing Energy</h3>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Partida</th>
                    <th>Cant.</th>
                    <th>Unit.</th>
                    <th>Opción A (2×12 kW)</th>
                    <th>Opción B (5+12 kW)</th>
                  </tr>
                </thead>
                <tbody>
                  {ECONOMIC_SUMMARY.map((r) => (
                    <tr key={r.item} className={r.isTotal ? "row-total" : ""}>
                      <td>{r.item}</td>
                      <td className="num">{r.qty}</td>
                      <td className="num">{r.unit}</td>
                      <td className="num">{r.optA}</td>
                      <td className="num">{r.optB}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="intro-copy">
              Frente a dos kits cerrados Swing Auyantepuy ($15.790 c/u = $31.580 USD con solo 4 baterías y exigiendo sumar
              una 5ª batería de $2.915 USD), el esquema modular por nodos ahorra más de $8.000 USD con autonomía real de 6 h.
            </p>

            <h3 className="section-heading">Hoja de ruta por fases (clic para activar en 3D)</h3>
            <div className="phase-list">
              {Object.values(PHASES).map((p) => {
                const selected = p.id === activePhaseId;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onSelectPhase(p.id)}
                    className={`phase-row ${selected ? "phase-row--active" : ""}`}
                  >
                    <div className="phase-row__top">
                      <span className="phase-badge" style={{ background: p.badgeColor }} />
                      <strong>{p.label}</strong>
                      <span className="phase-row__meta">{p.investmentRange}</span>
                    </div>
                    <p className="phase-row__desc">{p.scope}</p>
                    <div className="phase-row__foot">
                      <span>
                        <Sun size={12} /> {p.panelsNode1 + p.panelsNode2}×620 Wp ({p.pvPowerKwp.toFixed(2)} kWp)
                      </span>
                      <span>
                        <BatteryCharging size={12} /> {p.batteryModulesTotal} bat. ({p.grossKwh.toFixed(1)} kWh)
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {tab === "strings" && (
          <div className="drawer__section">
            <h3 className="section-heading">Arreglo de strings 2S y controladores MPPT (Tope 150 V DC)</h3>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Controlador</th>
                    <th>Paneles</th>
                    <th>Arreglo</th>
                    <th>Vmáx est.</th>
                    <th>Imp FV</th>
                    <th>I @ 48 V</th>
                  </tr>
                </thead>
                <tbody>
                  {MPPT_STRINGS_TABLE.map((r) => (
                    <tr key={r.controller} className={r.isTotal ? "row-total" : ""}>
                      <td>{r.controller}</td>
                      <td className="num">{r.panels}</td>
                      <td className="num">{r.array}</td>
                      <td className="num">{r.vmax}</td>
                      <td className="num">{r.imp}</td>
                      <td className="num">{r.i48v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="intro-copy">
              <strong>Nota técnica:</strong> 3 paneles en serie (3S) alcanzarían <strong>162,23 V DC</strong> (Voc 51,5 V ×
              1,05), superando el límite de 150 V DC de los controladores MPPT 100 A del catálogo. Por ello se adopta
              estrictamente arreglo <strong>2S (108,15 V DC)</strong>.
            </p>

            <h3 className="section-heading">Dimensiones físicas en techos Acerolit (Módulo 2,382 × 1,134 m · 32,5 kg)</h3>
            <div className="kpi-grid">
              <div className="kpi-box">
                <span className="kpi-box__label">Techo Galpón Cavas (16,69 m)</span>
                <strong className="kpi-box__val">6,904 m ocup. · 9,786 m libres</strong>
                <p className="intro-copy">6 módulos = 195,0 kg (20 mm mid-clamp)</p>
              </div>
              <div className="kpi-box">
                <span className="kpi-box__label">Techo Cuarto Datos (23,54 m)</span>
                <strong className="kpi-box__val">11,520 m ocup. · 12,020 m libres</strong>
                <p className="intro-copy">10 módulos = 325,0 kg (20 mm mid-clamp)</p>
              </div>
            </div>

            <h3 className="section-heading">Cableado, protecciones IP65/NEMA 4X y conectores</h3>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Tramo del circuito</th>
                    <th>Calibre / Norma</th>
                    <th>Herrajes y protecciones</th>
                  </tr>
                </thead>
                <tbody>
                  {CABLING_TABLE.map((c) => (
                    <tr key={c.run}>
                      <td>{c.run}</td>
                      <td>{c.cable}</td>
                      <td>{c.hardware}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "cargas" && (
          <div className="drawer__section">
            <p className="intro-copy">
              Levantamiento completo del parque (FP = 0,85 · η = 0,85 · Ciclo cavas 4 h marcha / 20 min defrost → F_trab =
              0,9231). Las filas resaltadas corresponden a la <strong>Fase 1 (Opción 1A)</strong>.
            </p>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Área / Equipo</th>
                    <th>Cant.</th>
                    <th>Pot. Total</th>
                    <th>kWh/día</th>
                    <th>Simult.</th>
                    <th>Fase</th>
                  </tr>
                </thead>
                <tbody>
                  {MASTER_LOAD_TABLE.map((row) => (
                    <tr
                      key={`${row.area}-${row.equip}`}
                      className={row.isTotal ? "row-total" : row.highlight ? "row-critical" : ""}
                    >
                      <td>
                        <strong>{row.equip}</strong>
                        <div className="tbl-sub">{row.area}</div>
                      </td>
                      <td className="num">{row.qty}</td>
                      <td className="num">{row.totalW}</td>
                      <td className="num">{row.kwhDay}</td>
                      <td className="num">{row.simultW}</td>
                      <td>
                        <span className="pill-phase">{row.phase}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "marino" && (
          <div className="drawer__section">
            <h3 className="section-heading">
              <Zap size={14} /> Normativa costera C5-M / CX y bienestar animal
            </h3>
            <div className="marine-list">
              {MARINE_AND_FAUNA_CRITERIA.map((item) => (
                <div key={item.category} className="marine-card">
                  <h4>{item.category}</h4>
                  <p>{item.spec}</p>
                </div>
              ))}
            </div>

            <h3 className="section-heading">
              <Leaf size={14} /> Impacto ecológico, social y comercial (25 años)
            </h3>
            <div className="kpi-grid">
              {ECOLOGICAL_IMPACT.map((e) => (
                <div key={e.label} className="kpi-box">
                  <span className="kpi-box__label">{e.label}</span>
                  <strong className="kpi-box__val" style={{ fontSize: "13.5px" }}>
                    {e.value}
                  </strong>
                </div>
              ))}
            </div>

            <h3 className="section-heading">
              <Wrench size={14} /> Plan de mantenimiento preventivo y limpieza
            </h3>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Frecuencia</th>
                    <th>Área</th>
                    <th>Procedimiento técnico</th>
                  </tr>
                </thead>
                <tbody>
                  {MAINTENANCE_PLAN.map((m) => (
                    <tr key={m.freq}>
                      <td>
                        <span className="pill-phase">{m.freq}</span>
                      </td>
                      <td>{m.area}</td>
                      <td>{m.task}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "referencia" && (
          <div className="drawer__section">
            <h3 className="section-heading">Levantamiento de campo — Nodo 1: Galpón de Cavas</h3>
            <figure className="ref-figure">
              <img src="/field/galpon-cavas-real.jpg" alt="Vista real Galpón de Cavas Waterland" />
              <figcaption>Galpón de Cavas real (techo rojo Acerolit, pórticos azules, Cava «Pettite», «Sammy» y Cava 3)</figcaption>
            </figure>
            <div className="ref-grid">
              <figure className="ref-figure">
                <img src="/field/cava-petit-real.jpg" alt="Cava Pettite real" />
                <figcaption>Cava «Pettite» (220 V / 13 A — Fase 1)</figcaption>
              </figure>
              <figure className="ref-figure">
                <img src="/field/tablero-petit-real.jpg" alt="Tablero control Cava Petit" />
                <figcaption>Tablero de control y termostato Cava «Pettite»</figcaption>
              </figure>
              <figure className="ref-figure">
                <img src="/field/cava-sammy-real.jpg" alt="Cava Sammy y gavetas" />
                <figcaption>Cava N.º 2 «Sammy» (25 A) + gavetas (Plan B)</figcaption>
              </figure>
              <figure className="ref-figure">
                <img src="/field/condensador-corrosion.jpg" alt="Corrosión salina en condensador" />
                <figcaption>Corrosión salina real → exige C5-M / CX + AISI 316</figcaption>
              </figure>
            </div>

            <h3 className="section-heading">Levantamiento de campo — Nodo 2: Cuarto de Datos / Telecom</h3>
            <div className="ref-grid">
              <figure className="ref-figure">
                <img src="/field/telecom-rack-real.jpg" alt="Rack Telecom Waterland" />
                <figcaption>Cuarto de Datos (switches, cableado azul/amarillo)</figcaption>
              </figure>
              <figure className="ref-figure">
                <img src="/field/telecom-cctv-fuentes.jpg" alt="Fuentes CCTV 860 W" />
                <figcaption>Fuentes duales de cámaras CCTV (860 W)</figcaption>
              </figure>
              <figure className="ref-figure">
                <img src="/field/telecom-ac-24k.jpg" alt="Aire acondicionado 24.000 BTU" />
                <figcaption>Aire acondicionado 24.000 BTU (2.500 W · Opción 1A)</figcaption>
              </figure>
              <figure className="ref-figure">
                <img src="/field/telecom-ups-real.jpg" alt="UPS Tripp-Lite existente" />
                <figcaption>UPS Tripp-Lite sobre bloques + tablero existente</figcaption>
              </figure>
            </div>

            <h3 className="section-heading">Mapa de ubicación exacta (Nodos y Gabinetes IP65)</h3>
            <figure className="ref-figure">
              <img src="/reference/mapa-ubicacion-exacta.jpg" alt="Ubicación exacta Cava Petit, Cuarto de Datos y Gabinetes IP65" />
              <figcaption>
                Verde derecha: Cava «Petit» · Flecha roja derecha: Gabinete IP65 Nodo 1 · Verde izquierda: Cuarto de Datos · Flecha roja izquierda: Gabinete IP65 Nodo 2
              </figcaption>
            </figure>

            <h3 className="section-heading">Propuesta visual y ubicación satelital</h3>
            <figure className="ref-figure">
              <img src="/reference/propuesta-cavas.jpg" alt="Propuesta visual Sistema Solar en Cavas" />
              <figcaption>Propuesta de diseño Nodo 1 — Galpón de Cavas + Cuarto Técnico Solar</figcaption>
            </figure>
            <div className="ref-grid">
              <figure className="ref-figure">
                <img src="/reference/satelite-punto2.jpg" alt="Ubicación satelital Nodo 1" />
                <figcaption>Nodo 1: Galpón de Cavas (16,69 m)</figcaption>
              </figure>
              <figure className="ref-figure">
                <img src="/reference/satelite-punto1.jpg" alt="Ubicación satelital Nodo 2" />
                <figcaption>Nodo 2: Cuarto de Datos / Telecom (23,54 m)</figcaption>
              </figure>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
